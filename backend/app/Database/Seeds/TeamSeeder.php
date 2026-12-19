<?php

namespace App\Database\Seeds;

use CodeIgniter\Database\Seeder;

class TeamSeeder extends Seeder
{
    public function run()
    {
        $now = date('Y-m-d H:i:s');

        $teams = [
            ['id' => 1, 'name' => 'Sales Team North', 'created_at' => $now, 'updated_at' => $now],
            ['id' => 2, 'name' => 'Sales Team South', 'created_at' => $now, 'updated_at' => $now],
        ];

        $this->db->table('teams')->ignore(true)->insertBatch($teams);
    }
}
