<?php

namespace App\Controllers\Api;

use App\Controllers\BaseController;
use App\Models\TeamModel;
use App\Models\UserModel;
use CodeIgniter\HTTP\ResponseInterface;

class TeamController extends BaseController
{
    /**
     * GET /api/admin/teams
     */
    public function index(): ResponseInterface
    {
        $db    = db_connect();
        $teams = $db->table('teams')
            ->select('teams.*, COUNT(users.id) AS member_count')
            ->join('users', 'users.team_id = teams.id', 'left')
            ->groupBy('teams.id')
            ->orderBy('teams.id', 'ASC')
            ->get()
            ->getResultArray();

        return $this->response->setJSON([
            'success' => true,
            'message' => 'Teams retrieved successfully.',
            'data'    => ['teams' => $teams],
        ]);
    }

    /**
     * POST /api/admin/teams
     */
    public function create(): ResponseInterface
    {
        $payload = $this->getPayload();
        $rules   = [
            'name' => 'required|min_length[2]|max_length[100]|is_unique[teams.name]',
        ];

        if (! $this->validateData($payload, $rules)) {
            return $this->response->setStatusCode(422)->setJSON([
                'success' => false,
                'message' => 'Validation failed.',
                'data'    => null,
                'errors'  => $this->validator->getErrors(),
            ]);
        }

        $teamModel = new TeamModel();
        $teamId    = $teamModel->insert([
            'name' => trim((string) $payload['name']),
        ], true);

        return $this->response->setStatusCode(201)->setJSON([
            'success' => true,
            'message' => 'Team created successfully.',
            'data'    => ['team' => $teamModel->find((int) $teamId)],
        ]);
    }

    /**
     * PUT /api/admin/teams/(:num)
     */
    public function update(int $id): ResponseInterface
    {
        $teamModel = new TeamModel();
        $existing  = $teamModel->find($id);

        if ($existing === null) {
            return $this->response->setStatusCode(404)->setJSON([
                'success' => false,
                'message' => 'Team not found.',
                'data'    => null,
            ]);
        }

        $payload = $this->getPayload();
        $rules   = [
            'name' => "required|min_length[2]|max_length[100]|is_unique[teams.name,id,{$id}]",
        ];

        if (! $this->validateData($payload, $rules)) {
            return $this->response->setStatusCode(422)->setJSON([
                'success' => false,
                'message' => 'Validation failed.',
                'data'    => null,
                'errors'  => $this->validator->getErrors(),
            ]);
        }

        $teamModel->skipValidation(true)->update($id, [
            'name' => trim((string) $payload['name']),
        ]);

        return $this->response->setJSON([
            'success' => true,
            'message' => 'Team updated successfully.',
            'data'    => ['team' => $teamModel->find($id)],
        ]);
    }

    /**
     * POST /api/admin/teams/(:num)/members
     * Assign a manager or normal user to this team.
     */
    public function assignMember(int $id): ResponseInterface
    {
        $teamModel = new TeamModel();
        $team      = $teamModel->find($id);

        if ($team === null) {
            return $this->response->setStatusCode(404)->setJSON([
                'success' => false,
                'message' => 'Team not found.',
                'data'    => null,
            ]);
        }

        $payload = $this->getPayload();
        $userId  = (int) ($payload['user_id'] ?? 0);

        $userModel = new UserModel();
        $user      = $userModel->find($userId);

        if ($user === null) {
            return $this->response->setStatusCode(404)->setJSON([
                'success' => false,
                'message' => 'User not found.',
                'data'    => null,
            ]);
        }

        if ($user['role'] === 'admin') {
            return $this->response->setStatusCode(422)->setJSON([
                'success' => false,
                'message' => 'Admin accounts are global and cannot be assigned as team members.',
                'data'    => null,
            ]);
        }

        $userModel->skipValidation(true)->update($userId, ['team_id' => $id]);

        return $this->response->setJSON([
            'success' => true,
            'message' => "{$user['name']} assigned to {$team['name']}.",
            'data'    => null,
        ]);
    }

    private function getPayload(): array
    {
        $payload = $this->request->getJSON(true);
        return is_array($payload) ? $payload : $this->request->getPost();
    }
}
