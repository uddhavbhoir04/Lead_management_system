<?php

namespace App\Database\Seeds;

use CodeIgniter\Database\Seeder;

class FollowUpSeeder extends Seeder
{
    public function run()
    {
        $now = date('Y-m-d H:i:s');

        $followUps = [
            [
                'id'                    => 1,
                'lead_id'               => 1,
                'old_status_id'         => 1,
                'new_status_id'         => 2,
                'type'                  => 'call',
                'message'               => 'Spoke with Aarav. Introduced product features and shared pricing brochure.',
                'next_interaction_date' => date('Y-m-d 11:00:00', strtotime('+2 days')),
                'created_by'            => 4,
                'created_at'            => $now,
            ],
            [
                'id'                    => 2,
                'lead_id'               => 2,
                'old_status_id'         => 1,
                'new_status_id'         => 2,
                'type'                  => 'whatsapp',
                'message'               => 'Sent introductory WhatsApp message and demo video link.',
                'next_interaction_date' => date('Y-m-d 15:00:00', strtotime('+1 day')),
                'created_by'            => 4,
                'created_at'            => $now,
            ],
            [
                'id'                    => 3,
                'lead_id'               => 2,
                'old_status_id'         => 2,
                'new_status_id'         => 3,
                'type'                  => 'call',
                'message'               => 'Diya liked the demo and requested a custom quote for 15 seats.',
                'next_interaction_date' => date('Y-m-d 16:00:00', strtotime('+3 days')),
                'created_by'            => 4,
                'created_at'            => $now,
            ],
            [
                'id'                    => 4,
                'lead_id'               => 3,
                'old_status_id'         => 1,
                'new_status_id'         => 4,
                'type'                  => 'email',
                'message'               => 'Emailed proposal PDF. Client asked to follow up next week after board review.',
                'next_interaction_date' => date('Y-m-d 10:30:00', strtotime('+5 days')),
                'created_by'            => 5,
                'created_at'            => $now,
            ],
            [
                'id'                    => 5,
                'lead_id'               => 4,
                'old_status_id'         => 3,
                'new_status_id'         => 5,
                'type'                  => 'meeting',
                'message'               => 'Completed onboarding call and received signed annual subscription.',
                'next_interaction_date' => null,
                'created_by'            => 5,
                'created_at'            => $now,
            ],
            [
                'id'                    => 6,
                'lead_id'               => 6,
                'old_status_id'         => 2,
                'new_status_id'         => 6,
                'type'                  => 'call',
                'message'               => 'Lead confirmed they chose an in-house solution for this quarter.',
                'next_interaction_date' => null,
                'created_by'            => 4,
                'created_at'            => $now,
            ],
            [
                'id'                    => 7,
                'lead_id'               => 7,
                'old_status_id'         => 1,
                'new_status_id'         => 3,
                'type'                  => 'call',
                'message'               => 'Reyansh is interested in the Pro plan and wants a live walkthrough.',
                'next_interaction_date' => date('Y-m-d 14:00:00', strtotime('+2 days')),
                'created_by'            => 6,
                'created_at'            => $now,
            ],
            [
                'id'                    => 8,
                'lead_id'               => 8,
                'old_status_id'         => 3,
                'new_status_id'         => 4,
                'type'                  => 'whatsapp',
                'message'               => 'Shared revised pricing sheet on WhatsApp; awaiting finance approval.',
                'next_interaction_date' => date('Y-m-d 12:00:00', strtotime('+4 days')),
                'created_by'            => 6,
                'created_at'            => $now,
            ],
            [
                'id'                    => 9,
                'lead_id'               => 10,
                'old_status_id'         => 4,
                'new_status_id'         => 5,
                'type'                  => 'meeting',
                'message'               => 'Finalized contract terms and activated account.',
                'next_interaction_date' => null,
                'created_by'            => 7,
                'created_at'            => $now,
            ],
            [
                'id'                    => 10,
                'lead_id'               => 14,
                'old_status_id'         => 2,
                'new_status_id'         => 4,
                'type'                  => 'email',
                'message'               => 'Sent comparison deck; scheduled follow-up call.',
                'next_interaction_date' => date('Y-m-d 17:00:00', strtotime('+3 days')),
                'created_by'            => 4,
                'created_at'            => $now,
            ],
            [
                'id'                    => 11,
                'lead_id'               => 26,
                'old_status_id'         => 1,
                'new_status_id'         => 3,
                'type'                  => 'meeting',
                'message'               => 'Zoom discovery call with Daniel. Strong fit for enterprise tier.',
                'next_interaction_date' => date('Y-m-d 18:30:00', strtotime('+2 days')),
                'created_by'            => 6,
                'created_at'            => $now,
            ],
            [
                'id'                    => 12,
                'lead_id'               => 29,
                'old_status_id'         => 4,
                'new_status_id'         => 5,
                'type'                  => 'email',
                'message'               => 'Payment received via invoice; handed over to customer success.',
                'next_interaction_date' => null,
                'created_by'            => 5,
                'created_at'            => $now,
            ],
        ];

        $this->db->table('follow_ups')->ignore(true)->insertBatch($followUps);
    }
}
