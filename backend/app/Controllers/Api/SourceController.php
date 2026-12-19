<?php

namespace App\Controllers\Api;

use App\Controllers\BaseController;
use App\Models\SourceModel;
use CodeIgniter\HTTP\ResponseInterface;

class SourceController extends BaseController
{
    /**
     * GET /api/admin/sources (Admin only)
     */
    public function index(): ResponseInterface
    {
        $sources = db_connect()->table('sources')
            ->select('sources.*, COUNT(leads.id) AS lead_count')
            ->join('leads', 'leads.source_id = sources.id', 'left')
            ->groupBy('sources.id')
            ->orderBy('sources.id', 'ASC')
            ->get()
            ->getResultArray();

        return $this->response->setJSON([
            'success' => true,
            'message' => 'Sources retrieved successfully.',
            'data'    => ['sources' => $sources],
        ]);
    }

    /**
     * GET /api/lookup/sources (All authenticated users)
     */
    public function lookup(): ResponseInterface
    {
        $sourceModel = new SourceModel();
        $sources     = $sourceModel
            ->select('id, name')
            ->where('is_active', 1)
            ->orderBy('name', 'ASC')
            ->findAll();

        return $this->response->setJSON([
            'success' => true,
            'message' => 'Active sources retrieved successfully.',
            'data'    => ['sources' => $sources],
        ]);
    }

    /**
     * POST /api/admin/sources
     */
    public function create(): ResponseInterface
    {
        $payload = $this->getPayload();
        $rules   = [
            'name' => 'required|min_length[2]|max_length[100]|is_unique[sources.name]',
        ];

        if (! $this->validateData($payload, $rules)) {
            return $this->response->setStatusCode(422)->setJSON([
                'success' => false,
                'message' => 'Validation failed.',
                'data'    => null,
                'errors'  => $this->validator->getErrors(),
            ]);
        }

        $sourceModel = new SourceModel();
        $sourceId    = $sourceModel->insert([
            'name'      => trim((string) $payload['name']),
            'is_active' => 1,
        ], true);

        return $this->response->setStatusCode(201)->setJSON([
            'success' => true,
            'message' => 'Source created successfully.',
            'data'    => ['source' => $sourceModel->find((int) $sourceId)],
        ]);
    }

    /**
     * PUT /api/admin/sources/(:num)
     */
    public function update(int $id): ResponseInterface
    {
        $sourceModel = new SourceModel();
        $existing    = $sourceModel->find($id);

        if ($existing === null) {
            return $this->response->setStatusCode(404)->setJSON([
                'success' => false,
                'message' => 'Source not found.',
                'data'    => null,
            ]);
        }

        $payload = $this->getPayload();
        $rules   = [
            'name' => "required|min_length[2]|max_length[100]|is_unique[sources.name,id,{$id}]",
        ];

        if (! $this->validateData($payload, $rules)) {
            return $this->response->setStatusCode(422)->setJSON([
                'success' => false,
                'message' => 'Validation failed.',
                'data'    => null,
                'errors'  => $this->validator->getErrors(),
            ]);
        }

        $sourceModel->skipValidation(true)->update($id, [
            'name' => trim((string) $payload['name']),
        ]);

        return $this->response->setJSON([
            'success' => true,
            'message' => 'Source updated successfully.',
            'data'    => ['source' => $sourceModel->find($id)],
        ]);
    }

    /**
     * PATCH /api/admin/sources/(:num)/status
     */
    public function toggleStatus(int $id): ResponseInterface
    {
        $sourceModel = new SourceModel();
        $existing    = $sourceModel->find($id);

        if ($existing === null) {
            return $this->response->setStatusCode(404)->setJSON([
                'success' => false,
                'message' => 'Source not found.',
                'data'    => null,
            ]);
        }

        $newStatus = (int) $existing['is_active'] === 1 ? 0 : 1;
        $sourceModel->skipValidation(true)->update($id, ['is_active' => $newStatus]);

        return $this->response->setJSON([
            'success' => true,
            'message' => $newStatus === 1 ? 'Source activated.' : 'Source deactivated.',
            'data'    => ['source' => $sourceModel->find($id)],
        ]);
    }

    /**
     * DELETE /api/admin/sources/(:num)
     */
    public function delete(int $id): ResponseInterface
    {
        $sourceModel = new SourceModel();
        if ($sourceModel->find($id) === null) {
            return $this->response->setStatusCode(404)->setJSON([
                'success' => false,
                'message' => 'Source not found.',
                'data'    => null,
            ]);
        }

        $result = $sourceModel->safeDelete($id);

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
