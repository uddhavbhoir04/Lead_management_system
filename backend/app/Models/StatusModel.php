<?php

namespace App\Models;

use CodeIgniter\Model;

class StatusModel extends Model
{
    protected $table            = 'statuses';
    protected $primaryKey       = 'id';
    protected $useAutoIncrement = true;
    protected $returnType       = 'array';
    protected $useSoftDeletes   = false;
    protected $allowedFields    = ['name', 'is_active'];

    protected $useTimestamps = true;
    protected $createdField  = 'created_at';
    protected $updatedField  = 'updated_at';

    protected $validationRules = [
        'name' => 'required|min_length[2]|max_length[100]|is_unique[statuses.name,id,{id}]',
    ];

    /**
     * Deactivate a status instead of hard-deleting it.
     */
    public function deactivate(int $id): bool
    {
        return $this->update($id, ['is_active' => 0]);
    }

    /**
     * Prevent hard-deleting a status if it is referenced by leads or follow-up history.
     *
     * @return array{success: bool, status: int, message: string}
     */
    public function safeDelete(int $id): array
    {
        $usedInLeads = $this->db->table('leads')
            ->where('status_id', $id)
            ->countAllResults() > 0;

        $usedInFollowUps = $this->db->table('follow_ups')
            ->groupStart()
                ->where('old_status_id', $id)
                ->orWhere('new_status_id', $id)
            ->groupEnd()
            ->countAllResults() > 0;

        if ($usedInLeads || $usedInFollowUps) {
            return [
                'success' => false,
                'status'  => 409,
                'message' => 'Cannot delete status because it is referenced by leads or follow-up history. Deactivate the status instead.',
            ];
        }

        $this->delete($id);

        return [
            'success' => true,
            'status'  => 200,
            'message' => 'Status deleted successfully.',
        ];
    }
}
