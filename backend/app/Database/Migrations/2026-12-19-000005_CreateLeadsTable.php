<?php

namespace App\Database\Migrations;

use CodeIgniter\Database\Migration;

class CreateLeadsTable extends Migration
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
            'name' => [
                'type'       => 'VARCHAR',
                'constraint' => 150,
            ],
            'country_code' => [
                'type'       => 'VARCHAR',
                'constraint' => 10,
                'default'    => '+91',
            ],
            'phone' => [
                'type'       => 'VARCHAR',
                'constraint' => 20,
            ],
            'source_id' => [
                'type'       => 'INT',
                'constraint' => 10,
                'unsigned'   => true,
            ],
            'status_id' => [
                'type'       => 'INT',
                'constraint' => 10,
                'unsigned'   => true,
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
            'updated_at' => [
                'type' => 'DATETIME',
                'null' => true,
            ],
            'deleted_at' => [
                'type' => 'DATETIME',
                'null' => true,
            ],
        ]);

        $this->forge->addKey('id', true);
        // Composite unique constraint across country_code and phone (applies even to soft-deleted leads)
        $this->forge->addUniqueKey(['country_code', 'phone'], 'uq_leads_country_phone');

        // Indexes for commonly filtered columns
        $this->forge->addKey('source_id');
        $this->forge->addKey('status_id');
        $this->forge->addKey('created_by');
        $this->forge->addKey('created_at');
        $this->forge->addKey('deleted_at');

        // RESTRICT prevents hard-deleting referenced sources, statuses, or users
        $this->forge->addForeignKey('source_id', 'sources', 'id', 'CASCADE', 'RESTRICT', 'fk_leads_source_id');
        $this->forge->addForeignKey('status_id', 'statuses', 'id', 'CASCADE', 'RESTRICT', 'fk_leads_status_id');
        $this->forge->addForeignKey('created_by', 'users', 'id', 'CASCADE', 'RESTRICT', 'fk_leads_created_by');

        $this->forge->createTable('leads', true, [
            'ENGINE'  => 'InnoDB',
            'CHARSET' => 'utf8mb4',
            'COLLATE' => 'utf8mb4_unicode_ci',
        ]);
    }

    public function down()
    {
        $this->forge->dropTable('leads', true);
    }
}
