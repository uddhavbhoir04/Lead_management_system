<?php

namespace App\Database\Seeds;

use CodeIgniter\Database\Seeder;

class SourceSeeder extends Seeder
{
    public function run()
    {
        $now = date('Y-m-d H:i:s');

        $sources = [
            ['id' => 1, 'name' => 'Website', 'is_active' => 1, 'created_at' => $now, 'updated_at' => $now],
            ['id' => 2, 'name' => 'Facebook', 'is_active' => 1, 'created_at' => $now, 'updated_at' => $now],
            ['id' => 3, 'name' => 'Other', 'is_active' => 1, 'created_at' => $now, 'updated_at' => $now],
        ];

        $this->db->table('sources')->ignore(true)->insertBatch($sources);
    }
}
