<?php

namespace App\Database\Seeds;

use CodeIgniter\Database\Seeder;

class DatabaseSeeder extends Seeder
{
    public function run()
    {
        // Run seeders in foreign-key dependency order
        $this->call('TeamSeeder');
        $this->call('UserSeeder');
        $this->call('SourceSeeder');
        $this->call('StatusSeeder');
        $this->call('LeadSeeder');
        $this->call('FollowUpSeeder');
    }
}
