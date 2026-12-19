<?php

namespace App\Models;

use CodeIgniter\Model;

class SourceModel extends Model
{
    protected $table            = 'sources';
    protected $primaryKey       = 'id';
    protected $useAutoIncrement = true;
    protected $returnType       = 'array';
    protected $useSoftDeletes   = false;
    protected $allowedFields    = ['name', 'is_active'];

    protected $useTimestamps = true;
    protected $createdField  = 'created_at';
    protected $updatedField  = 'updated_at';

    protected $validationRules = [
        'name' => 'required|min_length[2]|max_length[100]|is_unique[sources.name,id,{id}]',
    ];

    /**
     * Deactivate a source instead of hard-deleting it.
     */
    public function deactivate(int $id): bool
    {
        return $this->update($id, ['is_active' => 0]);
    }

    /**
     * Prevent hard-deleting a source if it is used by any leads (including soft-deleted leads).
     *
     * @return array{success: bool, status: int, message: string}
     */
    public function safeDelete(int $id): array
    {
        $isReferenced = $this->db->table('leads')
            ->where('source_id', $id)
            ->countAllResults() > 0;

        if ($isReferenced) {
            return [
                'success' => false,
                'status'  => 409,
                'message' => 'Cannot delete source because it is referenced by existing leads. Deactivate the source instead.',
            ];
        }

        $this->delete($id);

        return [
            'success' => true,
            'status'  => 200,
            'message' => 'Source deleted successfully.',
        ];
    }
}
