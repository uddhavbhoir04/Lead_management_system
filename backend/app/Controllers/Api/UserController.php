<?php

namespace App\Controllers\Api;

use App\Controllers\BaseController;
use App\Models\TeamModel;
use App\Models\UserModel;
use CodeIgniter\HTTP\ResponseInterface;

class UserController extends BaseController
{
    /**
     * GET /api/admin/users
     * Supports ?search=..., ?role=..., ?is_active=...
     */
    public function index(): ResponseInterface
    {
        $db      = db_connect();
        $builder = $db->table('users')
            ->select('users.id, users.name, users.email, users.role, users.team_id, teams.name AS team_name, users.is_active, users.created_at, users.updated_at')
            ->join('teams', 'teams.id = users.team_id', 'left');

        $search = trim((string) $this->request->getGet('search'));
        if ($search !== '') {
            $builder->groupStart()
                ->like('users.name', $search)
                ->orLike('users.email', $search)
                ->groupEnd();
        }

        $role = trim((string) $this->request->getGet('role'));
        if (in_array($role, ['admin', 'manager', 'user'], true)) {
            $builder->where('users.role', $role);
        }

        $isActive = $this->request->getGet('is_active');
        if ($isActive === '0' || $isActive === '1') {
            $builder->where('users.is_active', (int) $isActive);
        }

        $users = $builder->orderBy('users.id', 'ASC')->get()->getResultArray();

        return $this->response->setJSON([
            'success' => true,
            'message' => 'Users retrieved successfully.',
            'data'    => ['users' => $users],
        ]);
    }

    /**
     * POST /api/admin/users
     */
    public function create(): ResponseInterface
    {
        $payload = $this->getPayload();

        $rules = [
            'name'     => 'required|min_length[2]|max_length[100]',
            'email'    => 'required|valid_email|max_length[150]|is_unique[users.email]',
            'password' => 'required|min_length[6]',
            'role'     => 'required|in_list[admin,manager,user]',
        ];

        if (! $this->validateData($payload, $rules)) {
            return $this->validationError($this->validator->getErrors());
        }

        $role   = $payload['role'];
        $teamId = $this->normalizeTeamId($payload['team_id'] ?? null);

        $teamError = $this->validateTeamRequirement($role, $teamId);
        if ($teamError !== null) {
            return $this->validationError(['team_id' => $teamError]);
        }

        $userModel = new UserModel();
        $userId    = $userModel->insert([
            'name'      => trim((string) $payload['name']),
            'email'     => trim((string) $payload['email']),
            'password'  => password_hash((string) $payload['password'], PASSWORD_DEFAULT),
            'role'      => $role,
            'team_id'   => $teamId,
            'is_active' => isset($payload['is_active']) ? (int) (bool) $payload['is_active'] : 1,
        ], true);

        $created = $this->findSafeUser((int) $userId);

        return $this->response->setStatusCode(201)->setJSON([
            'success' => true,
            'message' => 'User created successfully.',
            'data'    => ['user' => $created],
        ]);
    }

    /**
     * PUT /api/admin/users/(:num)
     */
    public function update(int $id): ResponseInterface
    {
        $userModel = new UserModel();
        $existing  = $userModel->find($id);

        if ($existing === null) {
            return $this->response->setStatusCode(404)->setJSON([
                'success' => false,
                'message' => 'User not found.',
                'data'    => null,
            ]);
        }

        $payload = $this->getPayload();

        $rules = [
            'name'  => 'required|min_length[2]|max_length[100]',
            'email' => "required|valid_email|max_length[150]|is_unique[users.email,id,{$id}]",
            'role'  => 'required|in_list[admin,manager,user]',
        ];

        $newPassword = (string) ($payload['password'] ?? '');
        if ($newPassword !== '') {
            $rules['password'] = 'min_length[6]';
        }

        if (! $this->validateData($payload, $rules)) {
            return $this->validationError($this->validator->getErrors());
        }

        $newRole     = $payload['role'];
        $newIsActive = isset($payload['is_active'])
            ? (int) (bool) $payload['is_active']
            : (int) $existing['is_active'];
        $teamId = $this->normalizeTeamId($payload['team_id'] ?? null);

        $teamError = $this->validateTeamRequirement($newRole, $teamId);
        if ($teamError !== null) {
            return $this->validationError(['team_id' => $teamError]);
        }

        // Prevent deactivating or demoting the last active admin
        if ($this->wouldRemoveLastActiveAdmin($existing, $newRole, $newIsActive)) {
            return $this->response->setStatusCode(409)->setJSON([
                'success' => false,
                'message' => 'Cannot demote or deactivate the last active admin.',
                'data'    => null,
            ]);
        }

        $updateData = [
            'name'      => trim((string) $payload['name']),
            'email'     => trim((string) $payload['email']),
            'role'      => $newRole,
            'team_id'   => $teamId,
            'is_active' => $newIsActive,
        ];

        // Keep existing password if no new password was provided
        if ($newPassword !== '') {
            $updateData['password'] = password_hash($newPassword, PASSWORD_DEFAULT);
        }

        $userModel->skipValidation(true)->update($id, $updateData);

        return $this->response->setJSON([
            'success' => true,
            'message' => 'User updated successfully.',
            'data'    => ['user' => $this->findSafeUser($id)],
        ]);
    }

    /**
     * PATCH /api/admin/users/(:num)/status
     */
    public function toggleStatus(int $id): ResponseInterface
    {
        $userModel = new UserModel();
        $existing  = $userModel->find($id);

        if ($existing === null) {
            return $this->response->setStatusCode(404)->setJSON([
                'success' => false,
                'message' => 'User not found.',
                'data'    => null,
            ]);
        }

        $newIsActive = (int) $existing['is_active'] === 1 ? 0 : 1;

        if ($this->wouldRemoveLastActiveAdmin($existing, $existing['role'], $newIsActive)) {
            return $this->response->setStatusCode(409)->setJSON([
                'success' => false,
                'message' => 'Cannot deactivate the last active admin.',
                'data'    => null,
            ]);
        }

        $userModel->skipValidation(true)->update($id, ['is_active' => $newIsActive]);

        return $this->response->setJSON([
            'success' => true,
            'message' => $newIsActive === 1 ? 'User activated.' : 'User deactivated.',
            'data'    => ['user' => $this->findSafeUser($id)],
        ]);
    }

    private function wouldRemoveLastActiveAdmin(array $existing, string $newRole, int $newIsActive): bool
    {
        $wasActiveAdmin = $existing['role'] === 'admin' && (int) $existing['is_active'] === 1;
        $remainsActiveAdmin = $newRole === 'admin' && $newIsActive === 1;

        if (! $wasActiveAdmin || $remainsActiveAdmin) {
            return false;
        }

        $userModel = new UserModel();
        $activeAdmins = $userModel
            ->where('role', 'admin')
            ->where('is_active', 1)
            ->countAllResults();

        return $activeAdmins <= 1;
    }

    private function validateTeamRequirement(string $role, ?int $teamId): ?string
    {
        if (in_array($role, ['manager', 'user'], true) && $teamId === null) {
            return 'A valid team is required for managers and normal users.';
        }

        if ($teamId !== null) {
            $teamModel = new TeamModel();
            if ($teamModel->find($teamId) === null) {
                return 'Selected team does not exist.';
            }
        }

        return null;
    }

    private function normalizeTeamId($rawTeamId): ?int
    {
        if ($rawTeamId === null || $rawTeamId === '' || (int) $rawTeamId <= 0) {
            return null;
        }

        return (int) $rawTeamId;
    }

    private function findSafeUser(int $id): ?array
    {
        return db_connect()->table('users')
            ->select('users.id, users.name, users.email, users.role, users.team_id, teams.name AS team_name, users.is_active, users.created_at, users.updated_at')
            ->join('teams', 'teams.id = users.team_id', 'left')
            ->where('users.id', $id)
            ->get()
            ->getRowArray();
    }

    private function getPayload(): array
    {
        $payload = $this->request->getJSON(true);
        return is_array($payload) ? $payload : $this->request->getPost();
    }

    private function validationError(array $errors): ResponseInterface
    {
        return $this->response->setStatusCode(422)->setJSON([
            'success' => false,
            'message' => 'Validation failed.',
            'data'    => null,
            'errors'  => $errors,
        ]);
    }
}
