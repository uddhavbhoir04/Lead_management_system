<?php

namespace App\Database\Seeds;

use CodeIgniter\Database\Seeder;

class UserSeeder extends Seeder
{
    public function run()
    {
        $now          = date('Y-m-d H:i:s');
        $passwordHash = password_hash('Password@123', PASSWORD_DEFAULT);

        $users = [
            [
                'id'         => 1,
                'name'       => 'System Admin',
                'email'      => 'admin@lms.com',
                'password'   => $passwordHash,
                'role'       => 'admin',
                'team_id'    => null,
                'is_active'  => 1,
                'created_at' => $now,
                'updated_at' => $now,
            ],
            [
                'id'         => 2,
                'name'       => 'Rohan Sharma',
                'email'      => 'rohan.manager@lms.com',
                'password'   => $passwordHash,
                'role'       => 'manager',
                'team_id'    => 1,
                'is_active'  => 1,
                'created_at' => $now,
                'updated_at' => $now,
            ],
            [
                'id'         => 3,
                'name'       => 'Priya Nair',
                'email'      => 'priya.manager@lms.com',
                'password'   => $passwordHash,
                'role'       => 'manager',
                'team_id'    => 2,
                'is_active'  => 1,
                'created_at' => $now,
                'updated_at' => $now,
            ],
            [
                'id'         => 4,
                'name'       => 'Amit Verma',
                'email'      => 'amit@lms.com',
                'password'   => $passwordHash,
                'role'       => 'user',
                'team_id'    => 1,
                'is_active'  => 1,
                'created_at' => $now,
                'updated_at' => $now,
            ],
            [
                'id'         => 5,
                'name'       => 'Neha Gupta',
                'email'      => 'neha@lms.com',
                'password'   => $passwordHash,
                'role'       => 'user',
                'team_id'    => 1,
                'is_active'  => 1,
                'created_at' => $now,
                'updated_at' => $now,
            ],
            [
                'id'         => 6,
                'name'       => 'Karthik Reddy',
                'email'      => 'karthik@lms.com',
                'password'   => $passwordHash,
                'role'       => 'user',
                'team_id'    => 2,
                'is_active'  => 1,
                'created_at' => $now,
                'updated_at' => $now,
            ],
            [
                'id'         => 7,
                'name'       => 'Sneha Patil',
                'email'      => 'sneha@lms.com',
                'password'   => $passwordHash,
                'role'       => 'user',
                'team_id'    => 2,
                'is_active'  => 1,
                'created_at' => $now,
                'updated_at' => $now,
            ],
        ];

        $this->db->table('users')->ignore(true)->insertBatch($users);
    }
}
