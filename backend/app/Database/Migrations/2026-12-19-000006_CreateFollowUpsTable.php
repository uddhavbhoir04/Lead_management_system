<?php

namespace App\Database\Migrations;

use CodeIgniter\Database\Migration;

class CreateFollowUpsTable extends Migration
{
    public function up()
    {
        $this->forge->addField([
            'id' => [
                'type'           => 'INT',
                'constraint'     => 10,
                'unsigned'       => true,
                'auto_increment' => true,
            ],
            'lead_id' => [
                'type'       => 'INT',
                'constraint' => 10,
                'unsigned'   => true,
            ],
            'old_status_id' => [
                'type'       => 'INT',
                'constraint' => 10,
                'unsigned'   => true,
            ],
            'new_status_id' => [
                'type'       => 'INT',
                'constraint' => 10,
                'unsigned'   => true,
            ],
            'type' => [
                'type'       => 'VARCHAR',
                'constraint' => 50,
            ],
            'message' => [
                'type' => 'TEXT',
            ],
            'next_interaction_date' => [
                'type' => 'DATETIME',
                'null' => true,
            ],
            'created_by' => [
                'type'       => 'INT',
                'constraint' => 10,
                'unsigned'   => true,
            ],
            'created_at' => [
                'type' => 'DATETIME',
                'null' => true,
            ],
        ]);

        $this->forge->addKey('id', true);
        $this->forge->addKey('lead_id');
        $this->forge->addKey('new_status_id');
        $this->forge->addKey('created_by');
        $this->forge->addKey('next_interaction_date');
        $this->forge->addKey('created_at');

        // RESTRICT preserves historical follow-up records
        $this->forge->addForeignKey('lead_id', 'leads', 'id', 'CASCADE', 'RESTRICT', 'fk_follow_ups_lead_id');
        $this->forge->addForeignKey('old_status_id', 'statuses', 'id', 'CASCADE', 'RESTRICT', 'fk_follow_ups_old_status_id');
        $this->forge->addForeignKey('new_status_id', 'statuses', 'id', 'CASCADE', 'RESTRICT', 'fk_follow_ups_new_status_id');
        $this->forge->addForeignKey('created_by', 'users', 'id', 'CASCADE', 'RESTRICT', 'fk_follow_ups_created_by');

        $this->forge->createTable('follow_ups', true, [
            'ENGINE'  => 'InnoDB',
            'CHARSET' => 'utf8mb4',
            'COLLATE' => 'utf8mb4_unicode_ci',
        ]);
    }

    public function down()
    {
        $this->forge->dropTable('follow_ups', true);
    }
}
