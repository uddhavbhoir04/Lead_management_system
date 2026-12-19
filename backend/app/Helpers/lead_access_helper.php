<?php

use CodeIgniter\Database\BaseBuilder;

if (! function_exists('can_access_lead')) {
    /**
     * Check whether the authenticated user can access a specific lead.
     *
     * Rules:
     * - admin: can access every lead.
     * - manager: can access leads created by users in their own team (including their own leads).
     * - user: can access only their own leads.
     *
     * @param array    $currentUser     Authenticated user array from AuthFilter (id, role, team_id).
     * @param array    $lead            Lead row containing 'created_by'.
     * @param int|null $leadOwnerTeamId Team ID of the user who created the lead.
     */
    function can_access_lead(array $currentUser, array $lead, ?int $leadOwnerTeamId = null): bool
    {
        $role = $currentUser['role'] ?? '';

        if ($role === 'admin') {
            return true;
        }

        $isOwner = (int) ($lead['created_by'] ?? 0) === (int) ($currentUser['id'] ?? 0);

        if ($role === 'manager') {
            if ($isOwner) {
                return true;
            }

            $managerTeamId = isset($currentUser['team_id']) ? (int) $currentUser['team_id'] : null;

            return $managerTeamId !== null && $leadOwnerTeamId !== null && $managerTeamId === $leadOwnerTeamId;
        }

        // Standard 'user' role can only access their own leads
        return $isOwner;
    }
}

if (! function_exists('apply_lead_access_scope')) {
    /**
     * Apply role-based WHERE conditions to a Query Builder for listing leads.
     * Expects the query to join `users` on `users.id = leads.created_by` when role is 'manager'.
     */
    function apply_lead_access_scope(
        BaseBuilder $builder,
        array $currentUser,
        string $leadAlias = 'leads',
        string $userAlias = 'users'
    ): BaseBuilder {
        $role   = $currentUser['role'] ?? '';
        $userId = (int) ($currentUser['id'] ?? 0);

        if ($role === 'admin') {
            return $builder;
        }

        if ($role === 'manager') {
            $teamId = isset($currentUser['team_id']) ? (int) $currentUser['team_id'] : null;

            if ($teamId === null) {
                return $builder->where("{$leadAlias}.created_by", $userId);
            }

            return $builder->groupStart()
                ->where("{$leadAlias}.created_by", $userId)
                ->orWhere("{$userAlias}.team_id", $teamId)
                ->groupEnd();
        }

        return $builder->where("{$leadAlias}.created_by", $userId);
    }
}
