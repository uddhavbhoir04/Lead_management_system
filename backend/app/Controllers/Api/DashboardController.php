<?php

namespace App\Controllers\Api;

use App\Controllers\BaseController;
use App\Filters\AuthFilter;
use CodeIgniter\HTTP\ResponseInterface;

class DashboardController extends BaseController
{
    /**
     * Seeded ID for the "Converted" status (see StatusSeeder).
     * Using the immutable primary key instead of the editable `name` column
     * ensures conversion metrics stay accurate even if an admin renames the status.
     */
    private const CONVERTED_STATUS_ID = 5;

    public function __construct()
    {
        helper('lead_access');
    }

    /**
     * GET /api/dashboard
     * Returns aggregated metrics scoped by the authenticated user's role & team.
     */
    public function index(): ResponseInterface
    {
        $currentUser = AuthFilter::getCurrentUser();
        $db          = db_connect();

        // 1. Status-wise lead counts (COUNT + GROUP BY), also used to derive total & converted counts
        $statusCountBuilder = $db->table('leads')
            ->select('leads.status_id, COUNT(leads.id) AS lead_count')
            ->join('users', 'users.id = leads.created_by', 'left')
            ->where('leads.deleted_at', null)
            ->groupBy('leads.status_id');
        apply_lead_access_scope($statusCountBuilder, $currentUser, 'leads', 'users');
        $statusRows = $statusCountBuilder->get()->getResultArray();

        $statusCountMap = [];
        $totalLeads     = 0;
        foreach ($statusRows as $row) {
            $count = (int) $row['lead_count'];
            $statusCountMap[(int) $row['status_id']] = $count;
            $totalLeads += $count;
        }

        $convertedLeads = $statusCountMap[self::CONVERTED_STATUS_ID] ?? 0;
        $conversionRate = $totalLeads > 0
            ? round(($convertedLeads / $totalLeads) * 100, 1)
            : 0.0;

        $allStatuses = $db->table('statuses')
            ->select('id, name, is_active')
            ->orderBy('id', 'ASC')
            ->get()
            ->getResultArray();

        $statusCounts = [];
        foreach ($allStatuses as $status) {
            $id             = (int) $status['id'];
            $statusCounts[] = [
                'id'         => $id,
                'name'       => $status['name'],
                'is_active'  => (int) $status['is_active'],
                'lead_count' => $statusCountMap[$id] ?? 0,
            ];
        }

        // 4. Source-wise lead counts (COUNT + GROUP BY)
        $sourceCountBuilder = $db->table('leads')
            ->select('leads.source_id, COUNT(leads.id) AS lead_count')
            ->join('users', 'users.id = leads.created_by', 'left')
            ->where('leads.deleted_at', null)
            ->groupBy('leads.source_id');
        apply_lead_access_scope($sourceCountBuilder, $currentUser, 'leads', 'users');
        $sourceRows = $sourceCountBuilder->get()->getResultArray();

        $sourceCountMap = [];
        foreach ($sourceRows as $row) {
            $sourceCountMap[(int) $row['source_id']] = (int) $row['lead_count'];
        }

        $allSources = $db->table('sources')
            ->select('id, name, is_active')
            ->orderBy('id', 'ASC')
            ->get()
            ->getResultArray();

        $sourceCounts = [];
        foreach ($allSources as $source) {
            $id             = (int) $source['id'];
            $sourceCounts[] = [
                'id'         => $id,
                'name'       => $source['name'],
                'is_active'  => (int) $source['is_active'],
                'lead_count' => $sourceCountMap[$id] ?? 0,
            ];
        }

        // 5. Recent leads (latest 5)
        $recentBuilder = $db->table('leads')
            ->select(
                'leads.id, leads.name, leads.country_code, leads.phone, ' .
                'statuses.name AS status_name, sources.name AS source_name, ' .
                'users.name AS created_by_name, leads.created_at'
            )
            ->join('statuses', 'statuses.id = leads.status_id', 'left')
            ->join('sources', 'sources.id = leads.source_id', 'left')
            ->join('users', 'users.id = leads.created_by', 'left')
            ->where('leads.deleted_at', null);
        apply_lead_access_scope($recentBuilder, $currentUser, 'leads', 'users');
        $recentLeads = $recentBuilder
            ->orderBy('leads.created_at', 'DESC')
            ->orderBy('leads.id', 'DESC')
            ->limit(5)
            ->get()
            ->getResultArray();

        // 6. Upcoming follow-ups: latest follow-up per lead, excluding past dates
        $now              = date('Y-m-d H:i:s');
        $upcomingBuilder  = $db->table('follow_ups')
            ->select(
                'follow_ups.id, follow_ups.lead_id, leads.name AS lead_name, ' .
                'leads.country_code, leads.phone, follow_ups.type, follow_ups.message, ' .
                'follow_ups.next_interaction_date, statuses.name AS status_name'
            )
            ->join('leads', 'leads.id = follow_ups.lead_id', 'inner')
            ->join('statuses', 'statuses.id = leads.status_id', 'left')
            ->join('users', 'users.id = leads.created_by', 'left')
            ->where('leads.deleted_at', null)
            ->where('follow_ups.id = (SELECT MAX(f2.id) FROM follow_ups f2 WHERE f2.lead_id = leads.id)', null, false)
            ->where('follow_ups.next_interaction_date IS NOT NULL', null, false)
            ->where('follow_ups.next_interaction_date >=', $now);
        apply_lead_access_scope($upcomingBuilder, $currentUser, 'leads', 'users');
        $upcomingFollowUps = $upcomingBuilder
            ->orderBy('follow_ups.next_interaction_date', 'ASC')
            ->limit(5)
            ->get()
            ->getResultArray();

        return $this->response->setJSON([
            'success' => true,
            'message' => 'Dashboard data retrieved successfully.',
            'data'    => [
                'summary' => [
                    'total_leads'     => $totalLeads,
                    'converted_leads' => $convertedLeads,
                    'conversion_rate' => $conversionRate,
                ],
                'status_counts'      => $statusCounts,
                'source_counts'      => $sourceCounts,
                'recent_leads'       => $recentLeads,
                'upcoming_followups' => $upcomingFollowUps,
            ],
        ]);
    }
}
