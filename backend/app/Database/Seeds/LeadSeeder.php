<?php

namespace App\Database\Seeds;

use CodeIgniter\Database\Seeder;

class LeadSeeder extends Seeder
{
    public function run()
    {
        $now = date('Y-m-d H:i:s');

        // 30 realistic sample leads (phone numbers are already normalized to digits only)
        $leads = [
            ['id' => 1, 'name' => 'Aarav Mehta', 'country_code' => '+91', 'phone' => '9811001001', 'source_id' => 1, 'status_id' => 2, 'created_by' => 4],
            ['id' => 2, 'name' => 'Diya Kulkarni', 'country_code' => '+91', 'phone' => '9811001002', 'source_id' => 2, 'status_id' => 3, 'created_by' => 4],
            ['id' => 3, 'name' => 'Vivaan Joshi', 'country_code' => '+91', 'phone' => '9811001003', 'source_id' => 1, 'status_id' => 4, 'created_by' => 5],
            ['id' => 4, 'name' => 'Ananya Desai', 'country_code' => '+91', 'phone' => '9811001004', 'source_id' => 3, 'status_id' => 5, 'created_by' => 5],
            ['id' => 5, 'name' => 'Kabir Malhotra', 'country_code' => '+91', 'phone' => '9811001005', 'source_id' => 2, 'status_id' => 1, 'created_by' => 2],
            ['id' => 6, 'name' => 'Ishita Sengupta', 'country_code' => '+91', 'phone' => '9811001006', 'source_id' => 1, 'status_id' => 6, 'created_by' => 4],
            ['id' => 7, 'name' => 'Reyansh Kapoor', 'country_code' => '+91', 'phone' => '9811001007', 'source_id' => 1, 'status_id' => 3, 'created_by' => 6],
            ['id' => 8, 'name' => 'Meera Iyer', 'country_code' => '+91', 'phone' => '9811001008', 'source_id' => 2, 'status_id' => 4, 'created_by' => 6],
            ['id' => 9, 'name' => 'Arjun Menon', 'country_code' => '+91', 'phone' => '9811001009', 'source_id' => 3, 'status_id' => 2, 'created_by' => 7],
            ['id' => 10, 'name' => 'Saanvi Rao', 'country_code' => '+91', 'phone' => '9811001010', 'source_id' => 1, 'status_id' => 5, 'created_by' => 7],
            ['id' => 11, 'name' => 'Devansh Chatterjee', 'country_code' => '+91', 'phone' => '9811001011', 'source_id' => 2, 'status_id' => 1, 'created_by' => 3],
            ['id' => 12, 'name' => 'Kavya Nair', 'country_code' => '+91', 'phone' => '9811001012', 'source_id' => 1, 'status_id' => 2, 'created_by' => 4],
            ['id' => 13, 'name' => 'Siddharth Jain', 'country_code' => '+91', 'phone' => '9811001013', 'source_id' => 3, 'status_id' => 3, 'created_by' => 5],
            ['id' => 14, 'name' => 'Riya Bansal', 'country_code' => '+91', 'phone' => '9811001014', 'source_id' => 2, 'status_id' => 4, 'created_by' => 4],
            ['id' => 15, 'name' => 'Aditya Tiwari', 'country_code' => '+91', 'phone' => '9811001015', 'source_id' => 1, 'status_id' => 1, 'created_by' => 5],
            ['id' => 16, 'name' => 'Pooja Saxena', 'country_code' => '+91', 'phone' => '9811001016', 'source_id' => 2, 'status_id' => 5, 'created_by' => 6],
            ['id' => 17, 'name' => 'Nikhil Bhatia', 'country_code' => '+91', 'phone' => '9811001017', 'source_id' => 1, 'status_id' => 6, 'created_by' => 7],
            ['id' => 18, 'name' => 'Tanvi Gokhale', 'country_code' => '+91', 'phone' => '9811001018', 'source_id' => 3, 'status_id' => 2, 'created_by' => 6],
            ['id' => 19, 'name' => 'Harshvardhan Singh', 'country_code' => '+91', 'phone' => '9811001019', 'source_id' => 1, 'status_id' => 3, 'created_by' => 7],
            ['id' => 20, 'name' => 'Nandini Krishnan', 'country_code' => '+91', 'phone' => '9811001020', 'source_id' => 2, 'status_id' => 4, 'created_by' => 4],
            ['id' => 21, 'name' => 'Pranav Deshmukh', 'country_code' => '+91', 'phone' => '9811001021', 'source_id' => 1, 'status_id' => 1, 'created_by' => 5],
            ['id' => 22, 'name' => 'Shruti Agarwal', 'country_code' => '+91', 'phone' => '9811001022', 'source_id' => 3, 'status_id' => 2, 'created_by' => 6],
            ['id' => 23, 'name' => 'Manish Choudhary', 'country_code' => '+91', 'phone' => '9811001023', 'source_id' => 2, 'status_id' => 3, 'created_by' => 7],
            ['id' => 24, 'name' => 'Aishwarya Pillai', 'country_code' => '+91', 'phone' => '9811001024', 'source_id' => 1, 'status_id' => 5, 'created_by' => 4],
            ['id' => 25, 'name' => 'Gaurav Mishra', 'country_code' => '+91', 'phone' => '9811001025', 'source_id' => 2, 'status_id' => 1, 'created_by' => 5],
            ['id' => 26, 'name' => 'Daniel Carter', 'country_code' => '+1', 'phone' => '4155550101', 'source_id' => 1, 'status_id' => 3, 'created_by' => 6],
            ['id' => 27, 'name' => 'Sophia Martinez', 'country_code' => '+1', 'phone' => '4155550102', 'source_id' => 2, 'status_id' => 4, 'created_by' => 7],
            ['id' => 28, 'name' => 'Liam OConnor', 'country_code' => '+1', 'phone' => '4155550103', 'source_id' => 3, 'status_id' => 2, 'created_by' => 4],
            ['id' => 29, 'name' => 'Emma Thompson', 'country_code' => '+1', 'phone' => '4155550104', 'source_id' => 1, 'status_id' => 5, 'created_by' => 5],
            ['id' => 30, 'name' => 'Noah Williams', 'country_code' => '+1', 'phone' => '4155550105', 'source_id' => 2, 'status_id' => 6, 'created_by' => 6],
        ];

        foreach ($leads as &$lead) {
            $lead['created_at'] = $now;
            $lead['updated_at'] = $now;
            $lead['deleted_at'] = null;
        }
        unset($lead);

        $this->db->table('leads')->ignore(true)->insertBatch($leads);
    }
}
