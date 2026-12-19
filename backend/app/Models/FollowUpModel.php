<?php

namespace App\Models;

use CodeIgniter\Model;

class FollowUpModel extends Model
{
    protected $table            = 'follow_ups';
    protected $primaryKey       = 'id';
    protected $useAutoIncrement = true;
    protected $returnType       = 'array';
    protected $useSoftDeletes   = false;
    protected $allowedFields    = [
        'lead_id',
        'old_status_id',
        'new_status_id',
        'type',
        'message',
        'next_interaction_date',
        'created_by',
    ];

    // Follow-up history is immutable: only track created_at
    protected $useTimestamps = true;
    protected $createdField  = 'created_at';
    protected $updatedField  = '';

    protected $validationRules = [
        'lead_id'       => 'required|is_natural_no_zero',
        'old_status_id' => 'required|is_natural_no_zero',
        'new_status_id' => 'required|is_natural_no_zero',
        'type'          => 'required|in_list[Call,Meeting,Email,Site Visit,Other]',
        'message'       => 'required|min_length[2]',
        'created_by'    => 'required|is_natural_no_zero',
    ];
}
