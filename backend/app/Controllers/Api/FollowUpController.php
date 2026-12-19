<?php

namespace App\Controllers\Api;

use App\Controllers\BaseController;
use App\Filters\AuthFilter;
use App\Models\StatusModel;
use CodeIgniter\HTTP\ResponseInterface;
use Throwable;

class FollowUpController extends BaseController
{
    private const ALLOWED_TYPES = ['Call', 'Meeting', 'Email', 'Site Visit', 'Other'];

    public function __construct()
    {
        helper('lead_access');
    }

    /**
     * POST /api/leads/(:num)/follow-ups
     * Creates a follow-up history entry and updates lead status atomically inside a transaction.
     */
    public function create(int $leadId): ResponseInterface
    {
        $currentUser = AuthFilter::getCurrentUser();

        // 1. Verify lead exists and user has access before starting transaction
        $leadCheck = $this->findLeadAccessInfo($leadId);
        if ($leadCheck === null) {
            return $this->notFoundResponse();
        }

        $ownerTeamId = $leadCheck['owner_team_id'] !== null ? (int) $leadCheck['owner_team_id'] : null;
        if (! can_access_lead($currentUser, $leadCheck, $ownerTeamId)) {
            return $this->forbiddenResponse();
        }

        // 2. Validate follow-up fields
        $payload = $this->getPayload();
        [$errors, $clean] = $this->validateFollowUpInput($payload);
        if ($errors !== []) {
            return $this->response->setStatusCode(422)->setJSON([
                'success' => false,
                'message' => 'Validation failed.',
                'data'    => null,
                'errors'  => $errors,
            ]);
        }

        // 3. Start MySQL transaction and acquire a row-level lock (FOR UPDATE)
        $db = db_connect();
        $db->transBegin();

        try {
            $lockedLead = $db->query(
                'SELECT leads.id, leads.status_id, leads.created_by, users.team_id AS owner_team_id
                 FROM leads
                 LEFT JOIN users ON users.id = leads.created_by
                 WHERE leads.id = ? AND leads.deleted_at IS NULL
                 FOR UPDATE',
                [$leadId]
            )->getRowArray();

            if ($lockedLead === null) {
                $db->transRollback();
                return $this->notFoundResponse();
            }

            $lockedTeamId = $lockedLead['owner_team_id'] !== null ? (int) $lockedLead['owner_team_id'] : null;
            if (! can_access_lead($currentUser, $lockedLead, $lockedTeamId)) {
                $db->transRollback();
                return $this->forbiddenResponse();
            }

            // Always read old status from the locked database row, never from frontend
            $oldStatusId = (int) $lockedLead['status_id'];
            $newStatusId = $clean['status_id'];
            $now         = date('Y-m-d H:i:s');

            // Insert immutable follow-up history record (status may remain unchanged)
            $db->table('follow_ups')->insert([
                'lead_id'               => $leadId,
                'old_status_id'         => $oldStatusId,
                'new_status_id'         => $newStatusId,
                'type'                  => $clean['type'],
                'message'               => $clean['message'],
                'next_interaction_date' => $clean['next_interaction_date'],
                'created_by'            => (int) $currentUser['id'],
                'created_at'            => $now,
            ]);

            $followUpId = (int) $db->insertID();

            // Update lead's current status and updated_at timestamp
            $db->table('leads')
                ->where('id', $leadId)
                ->update([
                    'status_id'  => $newStatusId,
                    'updated_at' => $now,
                ]);

            if ($db->transStatus() === false) {
                $db->transRollback();
                return $this->serverErrorResponse('Transaction failed while saving follow-up.');
            }

            $db->transCommit();

            $createdFollowUp = $db->table('follow_ups')
                ->select(
                    'follow_ups.*, ' .
                    'old_st.name AS old_status_name, ' .
                    'new_st.name AS new_status_name, ' .
                    'users.name AS created_by_name'
                )
                ->join('statuses AS old_st', 'old_st.id = follow_ups.old_status_id', 'left')
                ->join('statuses AS new_st', 'new_st.id = follow_ups.new_status_id', 'left')
                ->join('users', 'users.id = follow_ups.created_by', 'left')
                ->where('follow_ups.id', $followUpId)
                ->get()
                ->getRowArray();

            return $this->response->setStatusCode(201)->setJSON([
                'success' => true,
                'message' => 'Follow-up recorded successfully.',
                'data'    => ['follow_up' => $createdFollowUp],
            ]);
        } catch (Throwable $e) {
            $db->transRollback();
            return $this->serverErrorResponse('An error occurred while recording the follow-up.');
        }
    }

    /**
     * GET /api/leads/(:num)/history
     * Returns chronological follow-up history (latest updates first).
     */
    public function history(int $leadId): ResponseInterface
    {
        $currentUser = AuthFilter::getCurrentUser();
        $leadCheck   = $this->findLeadAccessInfo($leadId);

        if ($leadCheck === null) {
            return $this->notFoundResponse();
        }

        $ownerTeamId = $leadCheck['owner_team_id'] !== null ? (int) $leadCheck['owner_team_id'] : null;
        if (! can_access_lead($currentUser, $leadCheck, $ownerTeamId)) {
            return $this->forbiddenResponse();
        }

        $history = db_connect()->table('follow_ups')
            ->select(
                'follow_ups.id, follow_ups.lead_id, ' .
                'follow_ups.old_status_id, old_st.name AS old_status_name, ' .
                'follow_ups.new_status_id, new_st.name AS new_status_name, ' .
                'follow_ups.type, follow_ups.message, follow_ups.next_interaction_date, ' .
                'follow_ups.created_by, users.name AS created_by_name, ' .
                'follow_ups.created_at'
            )
            ->join('statuses AS old_st', 'old_st.id = follow_ups.old_status_id', 'left')
            ->join('statuses AS new_st', 'new_st.id = follow_ups.new_status_id', 'left')
            ->join('users', 'users.id = follow_ups.created_by', 'left')
            ->where('follow_ups.lead_id', $leadId)
            ->orderBy('follow_ups.created_at', 'DESC')
            ->orderBy('follow_ups.id', 'DESC')
            ->get()
            ->getResultArray();

        return $this->response->setJSON([
            'success' => true,
            'message' => 'Lead history retrieved successfully.',
            'data'    => ['history' => $history],
        ]);
    }

    /**
     * @return array{0: array<string, string>, 1: array<string, mixed>}
     */
    private function validateFollowUpInput(array $payload): array
    {
        $errors = [];

        $statusId    = (int) ($payload['status_id'] ?? 0);
        $statusModel = new StatusModel();
        $status      = $statusId > 0 ? $statusModel->find($statusId) : null;
        if ($status === null || (int) $status['is_active'] !== 1) {
            $errors['status_id'] = 'Selected status must exist and be active.';
        }

        $type = trim((string) ($payload['type'] ?? ''));
        if (! in_array($type, self::ALLOWED_TYPES, true)) {
            $errors['type'] = 'Type must be one of: Call, Meeting, Email, Site Visit, Other.';
        }

        $message = trim((string) ($payload['message'] ?? ''));
        if ($message === '' || mb_strlen($message) < 2) {
            $errors['message'] = 'Follow-up message is required.';
        }

        $rawNextDate         = trim((string) ($payload['next_interaction_date'] ?? ''));
        $nextInteractionDate = null;
        if ($rawNextDate !== '') {
            $timestamp = strtotime($rawNextDate);
            if ($timestamp === false) {
                $errors['next_interaction_date'] = 'Next interaction date is invalid.';
            } else {
                $nextInteractionDate = date('Y-m-d H:i:s', $timestamp);
            }
        }

        return [
            $errors,
            [
                'status_id'             => $statusId,
                'type'                  => $type,
                'message'               => $message,
                'next_interaction_date' => $nextInteractionDate,
            ],
        ];
    }

    private function findLeadAccessInfo(int $leadId): ?array
    {
        return db_connect()->table('leads')
            ->select('leads.id, leads.status_id, leads.created_by, users.team_id AS owner_team_id')
            ->join('users', 'users.id = leads.created_by', 'left')
            ->where('leads.id', $leadId)
            ->where('leads.deleted_at', null)
            ->get()
            ->getRowArray();
    }

    private function getPayload(): array
    {
        $payload = $this->request->getJSON(true);
        return is_array($payload) ? $payload : $this->request->getPost();
    }

    private function notFoundResponse(): ResponseInterface
    {
        return $this->response->setStatusCode(404)->setJSON([
            'success' => false,
            'message' => 'Lead not found.',
            'data'    => null,
        ]);
    }

    private function forbiddenResponse(): ResponseInterface
    {
        return $this->response->setStatusCode(403)->setJSON([
            'success' => false,
            'message' => 'Forbidden: you do not have permission to access this lead.',
            'data'    => null,
        ]);
    }

    private function serverErrorResponse(string $message): ResponseInterface
    {
        return $this->response->setStatusCode(500)->setJSON([
            'success' => false,
            'message' => $message,
            'data'    => null,
        ]);
    }
}
