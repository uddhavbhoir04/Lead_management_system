<?php

namespace App\Controllers\Api;

use App\Controllers\BaseController;
use App\Models\StatusModel;
use CodeIgniter\HTTP\ResponseInterface;

class StatusController extends BaseController
{
    /**
     * GET /api/admin/statuses (Admin only)
     */
    public function index(): ResponseInterface
    {
        $db       = db_connect();
        $statuses = $db->table('statuses')
            ->select('statuses.*')
            ->orderBy('statuses.id', 'ASC')
            ->get()
            ->getResultArray();

        foreach ($statuses as &$status) {
            $leadCount = $db->table('leads')->where('status_id', $status['id'])->countAllResults();
            $followUpCount = $db->table('follow_ups')
                ->groupStart()
                    ->where('old_status_id', $status['id'])
                    ->orWhere('new_status_id', $status['id'])
                ->groupEnd()
                ->countAllResults();
            $status['usage_count'] = $leadCount + $followUpCount;
        }
        unset($status);

        return $this->response->setJSON([
            'success' => true,
            'message' => 'Statuses retrieved successfully.',
            'data'    => ['statuses' => $statuses],
        ]);
    }

    /**
     * GET /api/lookup/statuses (All authenticated users)
     */
    public function lookup(): ResponseInterface
    {
        $statusModel = new StatusModel();
        $statuses    = $statusModel
            ->select('id, name')
            ->where('is_active', 1)
            ->orderBy('id', 'ASC')
            ->findAll();

        return $this->response->setJSON([
            'success' => true,
            'message' => 'Active statuses retrieved successfully.',
            'data'    => ['statuses' => $statuses],
        ]);
    }

    /**
     * POST /api/admin/statuses
     */
    public function create(): ResponseInterface
    {
        $payload = $this->getPayload();
        $rules   = [
            'name' => 'required|min_length[2]|max_length[100]|is_unique[statuses.name]',
        ];

        if (! $this->validateData($payload, $rules)) {
            return $this->response->setStatusCode(422)->setJSON([
                'success' => false,
                'message' => 'Validation failed.',
                'data'    => null,
                'errors'  => $this->validator->getErrors(),
            ]);
        }

        $statusModel = new StatusModel();
        $statusId    = $statusModel->insert([
            'name'      => trim((string) $payload['name']),
            'is_active' => 1,
        ], true);

        return $this->response->setStatusCode(201)->setJSON([
            'success' => true,
            'message' => 'Status created successfully.',
            'data'    => ['status' => $statusModel->find((int) $statusId)],
        ]);
    }

    /**
     * PUT /api/admin/statuses/(:num)
     */
    public function update(int $id): ResponseInterface
    {
        $statusModel = new StatusModel();
        $existing    = $statusModel->find($id);

        if ($existing === null) {
            return $this->response->setStatusCode(404)->setJSON([
                'success' => false,
                'message' => 'Status not found.',
                'data'    => null,
            ]);
        }

        $payload = $this->getPayload();
        $rules   = [
            'name' => "required|min_length[2]|max_length[100]|is_unique[statuses.name,id,{$id}]",
        ];

        if (! $this->validateData($payload, $rules)) {
            return $this->response->setStatusCode(422)->setJSON([
                'success' => false,
                'message' => 'Validation failed.',
                'data'    => null,
                'errors'  => $this->validator->getErrors(),
            ]);
        }

        $statusModel->skipValidation(true)->update($id, [
            'name' => trim((string) $payload['name']),
        ]);

        return $this->response->setJSON([
            'success' => true,
            'message' => 'Status updated successfully.',
            'data'    => ['status' => $statusModel->find($id)],
        ]);
    }

    /**
     * PATCH /api/admin/statuses/(:num)/status
     */
    public function toggleStatus(int $id): ResponseInterface
    {
        $statusModel = new StatusModel();
        $existing    = $statusModel->find($id);

        if ($existing === null) {
            return $this->response->setStatusCode(404)->setJSON([
                'success' => false,
                'message' => 'Status not found.',
                'data'    => null,
            ]);
        }

        $newStatus = (int) $existing['is_active'] === 1 ? 0 : 1;
        $statusModel->skipValidation(true)->update($id, ['is_active' => $newStatus]);

        return $this->response->setJSON([
            'success' => true,
            'message' => $newStatus === 1 ? 'Status activated.' : 'Status deactivated.',
            'data'    => ['status' => $statusModel->find($id)],
        ]);
    }

    /**
     * DELETE /api/admin/statuses/(:num)
     */
    public function delete(int $id): ResponseInterface
    {
        $statusModel = new StatusModel();
        if ($statusModel->find($id) === null) {
            return $this->response->setStatusCode(404)->setJSON([
                'success' => false,
                'message' => 'Status not found.',
                'data'    => null,
            ]);
        }

        $result = $statusModel->safeDelete($id);

        return $this->response->setStatusCode($result['status'])->setJSON([
            'success' => $result['success'],
            'message' => $result['message'],
            'data'    => null,
        ]);
    }

    private function getPayload(): array
    {
        $payload = $this->request->getJSON(true);
        return is_array($payload) ? $payload : $this->request->getPost();
    }
}
