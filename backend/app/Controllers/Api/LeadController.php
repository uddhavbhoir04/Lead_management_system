<?php

namespace App\Controllers\Api;

use App\Controllers\BaseController;
use App\Filters\AuthFilter;
use App\Models\LeadModel;
use App\Models\SourceModel;
use App\Models\StatusModel;
use CodeIgniter\Database\Exceptions\DatabaseException;
use CodeIgniter\HTTP\ResponseInterface;

class LeadController extends BaseController
{
    public function __construct()
    {
        helper('lead_access');
    }

    /**
     * GET /api/leads
     * Server-side pagination, combined filters, sorting, and role-based scope.
     */
    public function index(): ResponseInterface
    {
        $currentUser = AuthFilter::getCurrentUser();

        $page  = max(1, (int) ($this->request->getGet('page') ?? 1));
        $limit = (int) ($this->request->getGet('limit') ?? 10);
        if ($limit < 1) {
            $limit = 10;
        }
        if ($limit > 100) {
            $limit = 100;
        }
        $offset = ($page - 1) * $limit;

        $db      = db_connect();
        $builder = $db->table('leads')
            ->select(
                'leads.id, leads.name, leads.country_code, leads.phone, ' .
                'leads.source_id, sources.name AS source_name, ' .
                'leads.status_id, statuses.name AS status_name, ' .
                'leads.created_by, users.name AS created_by_name, users.team_id AS owner_team_id, ' .
                'leads.created_at, leads.updated_at'
            )
            ->join('sources', 'sources.id = leads.source_id', 'left')
            ->join('statuses', 'statuses.id = leads.status_id', 'left')
            ->join('users', 'users.id = leads.created_by', 'left')
            ->where('leads.deleted_at', null);

        // Apply role-based access restriction (admin: all, manager: team+own, user: own)
        apply_lead_access_scope($builder, $currentUser, 'leads', 'users');

        // Combined filters
        $search = trim((string) $this->request->getGet('search'));
        if ($search !== '') {
            $builder->groupStart()
                ->like('leads.name', $search)
                ->orLike('leads.phone', $search)
                ->groupEnd();
        }

        $sourceId = (int) ($this->request->getGet('source_id') ?? 0);
        if ($sourceId > 0) {
            $builder->where('leads.source_id', $sourceId);
        }

        $statusId = (int) ($this->request->getGet('status_id') ?? 0);
        if ($statusId > 0) {
            $builder->where('leads.status_id', $statusId);
        }

        $createdBy = (int) ($this->request->getGet('created_by') ?? 0);
        if ($createdBy > 0 && in_array($currentUser['role'], ['admin', 'manager'], true)) {
            $builder->where('leads.created_by', $createdBy);
        }

        $startDate = trim((string) $this->request->getGet('start_date'));
        if ($startDate !== '' && preg_match('/^\d{4}-\d{2}-\d{2}$/', $startDate)) {
            $builder->where('leads.created_at >=', $startDate . ' 00:00:00');
        }

        $endDate = trim((string) $this->request->getGet('end_date'));
        if ($endDate !== '' && preg_match('/^\d{4}-\d{2}-\d{2}$/', $endDate)) {
            $builder->where('leads.created_at <=', $endDate . ' 23:59:59');
        }

        // Calculate total records using the exact same scope and filters
        $countBuilder = clone $builder;
        $totalRecords = (int) $countBuilder->countAllResults();
        $totalPages   = $totalRecords > 0 ? (int) ceil($totalRecords / $limit) : 1;

        // Sort by latest created_at, with id as stable secondary sort
        $leads = $builder
            ->orderBy('leads.created_at', 'DESC')
            ->orderBy('leads.id', 'DESC')
            ->limit($limit, $offset)
            ->get()
            ->getResultArray();

        return $this->response->setJSON([
            'success' => true,
            'message' => 'Leads retrieved successfully.',
            'data'    => [
                'leads'      => $leads,
                'pagination' => [
                    'currentPage'  => $page,
                    'totalPages'   => $totalPages,
                    'totalRecords' => $totalRecords,
                    'limit'        => $limit,
                ],
            ],
        ]);
    }

    /**
     * GET /api/leads/(:num)
     */
    public function show(int $id): ResponseInterface
    {
        $lead = $this->findLeadWithDetails($id);

        if ($lead === null) {
            return $this->notFoundResponse();
        }

        $currentUser = AuthFilter::getCurrentUser();
        $ownerTeamId = $lead['owner_team_id'] !== null ? (int) $lead['owner_team_id'] : null;

        if (! can_access_lead($currentUser, $lead, $ownerTeamId)) {
            return $this->forbiddenResponse();
        }

        return $this->response->setJSON([
            'success' => true,
            'message' => 'Lead retrieved successfully.',
            'data'    => ['lead' => $lead],
        ]);
    }

    /**
     * POST /api/leads
     */
    public function create(): ResponseInterface
    {
        $currentUser = AuthFilter::getCurrentUser();
        $payload     = $this->getPayload();

        [$errors, $clean] = $this->validateLeadInput($payload, true);
        if ($errors !== []) {
            return $this->validationErrorResponse($errors);
        }

        $leadModel = new LeadModel();

        // Check duplicate (country_code, phone) including soft-deleted leads
        $existing = $leadModel->withDeleted()
            ->where('country_code', $clean['country_code'])
            ->where('phone', $clean['phone'])
            ->first();

        if ($existing !== null) {
            $msg = $existing['deleted_at'] !== null
                ? "A deleted lead with phone {$clean['country_code']} {$clean['phone']} already exists."
                : "A lead with phone {$clean['country_code']} {$clean['phone']} already exists.";

            return $this->response->setStatusCode(409)->setJSON([
                'success' => false,
                'message' => $msg,
                'data'    => null,
            ]);
        }

        $db = db_connect();
        $db->transBegin();

        try {
            $now = date('Y-m-d H:i:s');

            // Never accept created_by from frontend; always use authenticated user's ID
            $db->table('leads')->insert([
                'name'         => $clean['name'],
                'country_code' => $clean['country_code'],
                'phone'        => $clean['phone'],
                'source_id'    => $clean['source_id'],
                'status_id'    => $clean['status_id'],
                'created_by'   => (int) $currentUser['id'],
                'created_at'   => $now,
                'updated_at'   => $now,
            ]);

            $leadId = (int) $db->insertID();

            // Create initial history entry inside the same transaction
            $db->table('follow_ups')->insert([
                'lead_id'               => $leadId,
                'old_status_id'         => $clean['status_id'],
                'new_status_id'         => $clean['status_id'],
                'type'                  => 'Other',
                'message'               => 'Lead created with initial status.',
                'next_interaction_date' => null,
                'created_by'            => (int) $currentUser['id'],
                'created_at'            => $now,
            ]);

            if ($db->transStatus() === false) {
                $db->transRollback();
                return $this->response->setStatusCode(500)->setJSON([
                    'success' => false,
                    'message' => 'Failed to create lead and initial history.',
                    'data'    => null,
                ]);
            }

            $db->transCommit();
        } catch (DatabaseException $e) {
            $db->transRollback();
            return $this->handleDatabaseException($e);
        } catch (\Throwable $e) {
            $db->transRollback();
            return $this->response->setStatusCode(500)->setJSON([
                'success' => false,
                'message' => 'Failed to create lead.',
                'data'    => null,
            ]);
        }

        return $this->response->setStatusCode(201)->setJSON([
            'success' => true,
            'message' => 'Lead created successfully.',
            'data'    => ['lead' => $this->findLeadWithDetails((int) $leadId)],
        ]);
    }

    /**
     * PUT /api/leads/(:num)
     */
    public function update(int $id): ResponseInterface
    {
        $existing = $this->findLeadWithDetails($id);

        if ($existing === null) {
            return $this->notFoundResponse();
        }

        $currentUser = AuthFilter::getCurrentUser();
        $ownerTeamId = $existing['owner_team_id'] !== null ? (int) $existing['owner_team_id'] : null;

        if (! can_access_lead($currentUser, $existing, $ownerTeamId)) {
            return $this->forbiddenResponse();
        }

        $payload = $this->getPayload();

        // Status cannot be changed via ordinary edit (Phase 6 handles status changes via follow-ups)
        if (isset($payload['status_id']) && (int) $payload['status_id'] !== (int) $existing['status_id']) {
            return $this->validationErrorResponse([
                'status_id' => 'Lead status cannot be changed during edit. Use follow-ups to update status.',
            ]);
        }

        [$errors, $clean] = $this->validateLeadInput($payload, false);
        if ($errors !== []) {
            return $this->validationErrorResponse($errors);
        }

        $leadModel = new LeadModel();

        // Check duplicate (country_code, phone) against all other leads including soft-deleted
        $duplicate = $leadModel->withDeleted()
            ->where('country_code', $clean['country_code'])
            ->where('phone', $clean['phone'])
            ->where('id !=', $id)
            ->first();

        if ($duplicate !== null) {
            $msg = $duplicate['deleted_at'] !== null
                ? "A deleted lead with phone {$clean['country_code']} {$clean['phone']} already exists."
                : "Another lead with phone {$clean['country_code']} {$clean['phone']} already exists.";

            return $this->response->setStatusCode(409)->setJSON([
                'success' => false,
                'message' => $msg,
                'data'    => null,
            ]);
        }

        try {
            $leadModel->skipValidation(true)->update($id, [
                'name'         => $clean['name'],
                'country_code' => $clean['country_code'],
                'phone'        => $clean['phone'],
                'source_id'    => $clean['source_id'],
            ]);
        } catch (DatabaseException $e) {
            return $this->handleDatabaseException($e);
        }

        return $this->response->setJSON([
            'success' => true,
            'message' => 'Lead updated successfully.',
            'data'    => ['lead' => $this->findLeadWithDetails($id)],
        ]);
    }

    /**
     * DELETE /api/leads/(:num)
     * Soft-deletes the lead.
     */
    public function delete(int $id): ResponseInterface
    {
        $existing = $this->findLeadWithDetails($id);

        if ($existing === null) {
            return $this->notFoundResponse();
        }

        $currentUser = AuthFilter::getCurrentUser();
        $ownerTeamId = $existing['owner_team_id'] !== null ? (int) $existing['owner_team_id'] : null;

        if (! can_access_lead($currentUser, $existing, $ownerTeamId)) {
            return $this->forbiddenResponse();
        }

        $leadModel = new LeadModel();
        $leadModel->delete($id);

        return $this->response->setJSON([
            'success' => true,
            'message' => 'Lead deleted successfully.',
            'data'    => null,
        ]);
    }

    /**
     * GET /api/lookup/users
     * Returns permitted creator options for the lead filter dropdown.
     */
    public function lookupCreators(): ResponseInterface
    {
        $currentUser = AuthFilter::getCurrentUser();
        $builder     = db_connect()->table('users')
            ->select('id, name, role')
            ->where('is_active', 1)
            ->orderBy('name', 'ASC');

        if ($currentUser['role'] === 'manager') {
            $builder->where('team_id', $currentUser['team_id']);
        } elseif ($currentUser['role'] === 'user') {
            $builder->where('id', $currentUser['id']);
        }

        return $this->response->setJSON([
            'success' => true,
            'message' => 'Permitted users retrieved.',
            'data'    => ['users' => $builder->get()->getResultArray()],
        ]);
    }

    /**
     * Validate and normalize lead input fields.
     *
     * @return array{0: array<string, string>, 1: array<string, mixed>}
     */
    private function validateLeadInput(array $payload, bool $requireStatus): array
    {
        $errors = [];

        $name = trim((string) ($payload['name'] ?? ''));
        if ($name === '' || mb_strlen($name) < 2 || mb_strlen($name) > 150) {
            $errors['name'] = 'Name is required and must be between 2 and 150 characters.';
        }

        $countryCode = preg_replace('/\s+/', '', trim((string) ($payload['country_code'] ?? '')));
        if (! preg_match('/^\+\d{1,4}$/', $countryCode)) {
            $errors['country_code'] = 'Country code must start with + followed by 1 to 4 digits (e.g. +91).';
        }

        // Normalize spaces, hyphens, parentheses, and dots before validating digits & length
        $rawPhone        = trim((string) ($payload['phone'] ?? ''));
        $normalizedPhone = preg_replace('/[\s\-\(\)\.]+/', '', $rawPhone);
        if (! preg_match('/^\d{7,15}$/', $normalizedPhone)) {
            $errors['phone'] = 'Phone number must contain 7 to 15 digits after removing spaces and hyphens.';
        }

        $sourceId    = (int) ($payload['source_id'] ?? 0);
        $sourceModel = new SourceModel();
        $source      = $sourceId > 0 ? $sourceModel->find($sourceId) : null;
        if ($source === null || (int) $source['is_active'] !== 1) {
            $errors['source_id'] = 'Selected source must exist and be active.';
        }

        $statusId = (int) ($payload['status_id'] ?? 0);
        if ($requireStatus) {
            $statusModel = new StatusModel();
            $status      = $statusId > 0 ? $statusModel->find($statusId) : null;
            if ($status === null || (int) $status['is_active'] !== 1) {
                $errors['status_id'] = 'Selected status must exist and be active.';
            }
        }

        return [
            $errors,
            [
                'name'         => $name,
                'country_code' => $countryCode,
                'phone'        => (string) $normalizedPhone,
                'source_id'    => $sourceId,
                'status_id'    => $statusId,
            ],
        ];
    }

    private function findLeadWithDetails(int $id): ?array
    {
        return db_connect()->table('leads')
            ->select(
                'leads.id, leads.name, leads.country_code, leads.phone, ' .
                'leads.source_id, sources.name AS source_name, ' .
                'leads.status_id, statuses.name AS status_name, ' .
                'leads.created_by, users.name AS created_by_name, users.team_id AS owner_team_id, ' .
                'leads.created_at, leads.updated_at'
            )
            ->join('sources', 'sources.id = leads.source_id', 'left')
            ->join('statuses', 'statuses.id = leads.status_id', 'left')
            ->join('users', 'users.id = leads.created_by', 'left')
            ->where('leads.id', $id)
            ->where('leads.deleted_at', null)
            ->get()
            ->getRowArray();
    }

    private function handleDatabaseException(DatabaseException $e): ResponseInterface
    {
        // MySQL error 1062 = Duplicate entry
        if ($e->getCode() === 1062 || str_contains($e->getMessage(), 'Duplicate entry')) {
            return $this->response->setStatusCode(409)->setJSON([
                'success' => false,
                'message' => 'A lead with this country code and phone number already exists.',
                'data'    => null,
            ]);
        }

        return $this->response->setStatusCode(500)->setJSON([
            'success' => false,
            'message' => 'A database error occurred while saving the lead.',
            'data'    => null,
        ]);
    }

    private function getPayload(): array
    {
        $payload = $this->request->getJSON(true);
        return is_array($payload) ? $payload : $this->request->getPost();
    }

    private function validationErrorResponse(array $errors): ResponseInterface
    {
        return $this->response->setStatusCode(422)->setJSON([
            'success' => false,
            'message' => 'Validation failed.',
            'data'    => null,
            'errors'  => $errors,
        ]);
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
}
