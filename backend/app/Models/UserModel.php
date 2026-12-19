<?php

namespace App\Models;

use CodeIgniter\Model;

class UserModel extends Model
{
    protected $table            = 'users';
    protected $primaryKey       = 'id';
    protected $useAutoIncrement = true;
    protected $returnType       = 'array';
    protected $useSoftDeletes   = false;
    protected $allowedFields    = [
        'name',
        'email',
        'password',
        'role',
        'team_id',
        'is_active',
    ];

    protected $useTimestamps = true;
    protected $createdField  = 'created_at';
    protected $updatedField  = 'updated_at';

    protected $validationRules = [
        'name'     => 'required|min_length[2]|max_length[100]',
        'email'    => 'required|valid_email|max_length[150]|is_unique[users.email,id,{id}]',
        'password' => 'required|min_length[6]',
        'role'     => 'required|in_list[admin,manager,user]',
        'team_id'  => 'permit_empty|is_natural_no_zero',
    ];

    /**
     * Deactivate a user instead of hard-deleting them.
     */
    public function deactivate(int $id): bool
    {
        return $this->update($id, ['is_active' => 0]);
    }

    /**
     * Prevent hard-deleting a user if they created any leads or follow-ups.
     *
     * @return array{success: bool, status: int, message: string}
     */
    public function safeDelete(int $id): array
    {
        $hasLeads = $this->db->table('leads')
            ->where('created_by', $id)
            ->countAllResults() > 0;

        $hasFollowUps = $this->db->table('follow_ups')
            ->where('created_by', $id)
            ->countAllResults() > 0;

        if ($hasLeads || $hasFollowUps) {
            return [
                'success' => false,
                'status'  => 409,
                'message' => 'Cannot delete user because they are referenced by existing leads or follow-ups. Deactivate the user instead.',
            ];
        }

        $this->delete($id);

        return [
            'success' => true,
            'status'  => 200,
            'message' => 'User deleted successfully.',
        ];
    }
}
