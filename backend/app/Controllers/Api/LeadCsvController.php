<?php

namespace App\Controllers\Api;

use App\Controllers\BaseController;
use App\Filters\AuthFilter;
use App\Models\LeadModel;
use CodeIgniter\HTTP\ResponseInterface;
use Throwable;

class LeadCsvController extends BaseController
{
    private const MAX_FILE_SIZE_BYTES = 2097152; // 2 MB
    private const MAX_RECORDS         = 1000;
    private const EXPECTED_HEADERS    = ['name', 'country_code', 'phone', 'source', 'status'];

    public function __construct()
    {
        helper('lead_access');
    }

    /**
     * GET /api/leads/import-template
     * Admin & Manager only (enforced by RoleFilter).
     */
    public function template(): ResponseInterface
    {
        $handle = fopen('php://temp', 'r+');
        fputcsv($handle, self::EXPECTED_HEADERS);
        fputcsv($handle, ['Aarav Mehta', '+91', '9811009901', 'Website', 'New']);
        fputcsv($handle, ['Sophia Carter', '+1', '4155550199', 'Facebook', 'Contacted']);

        rewind($handle);
        $csvContent = stream_get_contents($handle);
        fclose($handle);

        return $this->response
            ->setHeader('Content-Type', 'text/csv; charset=UTF-8')
            ->setHeader('Content-Disposition', 'attachment; filename="leads_import_template.csv"')
            ->setBody($csvContent);
    }

    /**
     * POST /api/leads/import
     * Admin & Manager only (enforced by RoleFilter).
     */
    public function import(): ResponseInterface
    {
        $file = $this->request->getFile('file');

        if ($file === null || ! $file->isValid()) {
            return $this->errorResponse(422, 'Please upload a valid CSV file.');
        }

        if ($file->getSize() > self::MAX_FILE_SIZE_BYTES) {
            return $this->errorResponse(422, 'File size exceeds the 2 MB limit.');
        }

        $extension = strtolower((string) $file->getClientExtension());
        if ($extension !== 'csv') {
            return $this->errorResponse(422, 'Only .csv files are allowed.');
        }

        $handle = fopen($file->getTempName(), 'rb');
        if ($handle === false) {
            return $this->errorResponse(500, 'Unable to read the uploaded CSV file.');
        }

        // Strip UTF-8 BOM if present
        $bom = fread($handle, 3);
        if ($bom !== "\xEF\xBB\xBF") {
            rewind($handle);
        }

        $rawHeaders = fgetcsv($handle);
        if ($rawHeaders === false) {
            fclose($handle);
            return $this->errorResponse(422, 'CSV file is empty or missing headers.');
        }

        $headers = array_map(
            static fn ($h) => strtolower(trim((string) $h)),
            $rawHeaders
        );

        if ($headers !== self::EXPECTED_HEADERS) {
            fclose($handle);
            return $this->errorResponse(
                422,
                'Invalid CSV headers. Expected: ' . implode(', ', self::EXPECTED_HEADERS)
            );
        }

        // Read all non-empty data rows up to MAX_RECORDS + 1 to enforce the 1000-record limit
        $rows      = [];
        $rowNumber = 1;
        while (($row = fgetcsv($handle)) !== false) {
            $rowNumber++;
            $nonEmpty = array_filter($row, static fn ($v) => trim((string) $v) !== '');
            if ($nonEmpty === []) {
                continue;
            }

            $rows[] = ['row_number' => $rowNumber, 'values' => $row];
            if (count($rows) > self::MAX_RECORDS) {
                fclose($handle);
                return $this->errorResponse(
                    422,
                    'CSV exceeds the maximum limit of ' . self::MAX_RECORDS . ' records.'
                );
            }
        }
        fclose($handle);

        $db          = db_connect();
        $currentUser = AuthFilter::getCurrentUser();
        $leadModel   = new LeadModel();

        // Preload active sources and statuses keyed by lowercase name
        $sourceMap = [];
        foreach ($db->table('sources')->select('id, name')->where('is_active', 1)->get()->getResultArray() as $s) {
            $sourceMap[strtolower(trim($s['name']))] = (int) $s['id'];
        }

        $statusMap = [];
        foreach ($db->table('statuses')->select('id, name')->where('is_active', 1)->get()->getResultArray() as $st) {
            $statusMap[strtolower(trim($st['name']))] = (int) $st['id'];
        }

        $total           = count($rows);
        $imported        = 0;
        $duplicate       = 0;
        $invalid         = 0;
        $errors          = [];
        $seenPhonesInCsv = [];

        foreach ($rows as $entry) {
            $num  = $entry['row_number'];
            $cols = $entry['values'];

            if (count($cols) < 5) {
                $invalid++;
                $errors[] = ['row' => $num, 'reason' => 'Row does not contain all 5 required columns.'];
                continue;
            }

            $name        = trim((string) $cols[0]);
            $countryCode = preg_replace('/\s+/', '', trim((string) $cols[1]));
            $rawPhone    = trim((string) $cols[2]);
            $phone       = preg_replace('/[\s\-\(\)\.]+/', '', $rawPhone);
            $sourceName  = strtolower(trim((string) $cols[3]));
            $statusName  = strtolower(trim((string) $cols[4]));

            if ($name === '' || mb_strlen($name) < 2 || mb_strlen($name) > 150) {
                $invalid++;
                $errors[] = ['row' => $num, 'reason' => 'Name must be between 2 and 150 characters.'];
                continue;
            }

            if (! preg_match('/^\+\d{1,4}$/', $countryCode)) {
                $invalid++;
                $errors[] = ['row' => $num, 'reason' => 'Country code must start with + followed by 1 to 4 digits.'];
                continue;
            }

            if (! preg_match('/^\d{7,15}$/', $phone)) {
                $invalid++;
                $errors[] = ['row' => $num, 'reason' => 'Phone must contain 7 to 15 digits.'];
                continue;
            }

            if (! isset($sourceMap[$sourceName])) {
                $invalid++;
                $errors[] = ['row' => $num, 'reason' => "Source \"{$cols[3]}\" does not exist or is inactive."];
                continue;
            }

            if (! isset($statusMap[$statusName])) {
                $invalid++;
                $errors[] = ['row' => $num, 'reason' => "Status \"{$cols[4]}\" does not exist or is inactive."];
                continue;
            }

            $phoneKey = $countryCode . '|' . $phone;
            if (isset($seenPhonesInCsv[$phoneKey])) {
                $duplicate++;
                $errors[] = ['row' => $num, 'reason' => "Duplicate phone {$countryCode} {$phone} within the CSV file."];
                continue;
            }
            $seenPhonesInCsv[$phoneKey] = true;

            // Check against existing leads (including soft-deleted), without leaking any record details
            $existing = $leadModel->withDeleted()
                ->select('id')
                ->where('country_code', $countryCode)
                ->where('phone', $phone)
                ->first();

            if ($existing !== null) {
                $duplicate++;
                $errors[] = ['row' => $num, 'reason' => "A lead with phone {$countryCode} {$phone} already exists."];
                continue;
            }

            $sourceId = $sourceMap[$sourceName];
            $statusId = $statusMap[$statusName];

            $db->transBegin();
            try {
                $now = date('Y-m-d H:i:s');

                $db->table('leads')->insert([
                    'name'         => $name,
                    'country_code' => $countryCode,
                    'phone'        => $phone,
                    'source_id'    => $sourceId,
                    'status_id'    => $statusId,
                    'created_by'   => (int) $currentUser['id'],
                    'created_at'   => $now,
                    'updated_at'   => $now,
                ]);

                $leadId = (int) $db->insertID();

                $db->table('follow_ups')->insert([
                    'lead_id'               => $leadId,
                    'old_status_id'         => $statusId,
                    'new_status_id'         => $statusId,
                    'type'                  => 'Other',
                    'message'               => 'Lead imported via CSV.',
                    'next_interaction_date' => null,
                    'created_by'            => (int) $currentUser['id'],
                    'created_at'            => $now,
                ]);

                if ($db->transStatus() === false) {
                    $db->transRollback();
                    $invalid++;
                    $errors[] = ['row' => $num, 'reason' => 'Database transaction failed for this row.'];
                    continue;
                }

                $db->transCommit();
                $imported++;
            } catch (Throwable $e) {
                $db->transRollback();
                $invalid++;
                $errors[] = ['row' => $num, 'reason' => 'Failed to save lead for this row.'];
            }
        }

        return $this->response->setJSON([
            'success' => true,
            'message' => 'CSV import completed.',
            'data'    => [
                'summary' => [
                    'total'     => $total,
                    'imported'  => $imported,
                    'duplicate' => $duplicate,
                    'invalid'   => $invalid,
                ],
                'errors' => $errors,
            ],
        ]);
    }

    /**
     * GET /api/leads/export
     * Admin & Manager only (enforced by RoleFilter).
     */
    public function export(): ResponseInterface
    {
        $currentUser = AuthFilter::getCurrentUser();
        $db          = db_connect();

        $builder = $db->table('leads')
            ->select(
                'leads.name, leads.country_code, leads.phone, ' .
                'sources.name AS source_name, statuses.name AS status_name, ' .
                'users.name AS created_by_name, leads.created_at, leads.updated_at'
            )
            ->join('sources', 'sources.id = leads.source_id', 'left')
            ->join('statuses', 'statuses.id = leads.status_id', 'left')
            ->join('users', 'users.id = leads.created_by', 'left')
            ->where('leads.deleted_at', null);

        // Apply same role scope as lead listing
        apply_lead_access_scope($builder, $currentUser, 'leads', 'users');

        // Apply all existing search and filters
        $search = trim((string) $this->request->getGet('search'));
        if ($search !== '') {
            $builder->groupStart()
                ->like('leads.name', $search)
                ->orLike('leads.phone', $search)
                ->groupEnd();
        }

        $sourceId = (int) ($this->request->getGet('source_id') ?? 0);
        if ($sourceId > 0) {
            $builder->where('leads.source_id', $sourceId);
        }

        $statusId = (int) ($this->request->getGet('status_id') ?? 0);
        if ($statusId > 0) {
            $builder->where('leads.status_id', $statusId);
        }

        $createdBy = (int) ($this->request->getGet('created_by') ?? 0);
        if ($createdBy > 0) {
            $builder->where('leads.created_by', $createdBy);
        }

        $startDate = trim((string) $this->request->getGet('start_date'));
        if ($startDate !== '' && preg_match('/^\d{4}-\d{2}-\d{2}$/', $startDate)) {
            $builder->where('leads.created_at >=', $startDate . ' 00:00:00');
        }

        $endDate = trim((string) $this->request->getGet('end_date'));
        if ($endDate !== '' && preg_match('/^\d{4}-\d{2}-\d{2}$/', $endDate)) {
            $builder->where('leads.created_at <=', $endDate . ' 23:59:59');
        }

        $leads = $builder
            ->orderBy('leads.created_at', 'DESC')
            ->orderBy('leads.id', 'DESC')
            ->get()
            ->getResultArray();

        $handle = fopen('php://temp', 'r+');
        fputcsv($handle, [
            'Name',
            'Country Code',
            'Phone',
            'Source',
            'Status',
            'Created By',
            'Created At',
            'Updated At',
        ]);

        foreach ($leads as $lead) {
            fputcsv($handle, [
                $this->sanitizeCsvCell((string) $lead['name']),
                $this->sanitizeCsvCell((string) $lead['country_code']),
                $this->sanitizeCsvCell((string) $lead['phone']),
                $this->sanitizeCsvCell((string) ($lead['source_name'] ?? '')),
                $this->sanitizeCsvCell((string) ($lead['status_name'] ?? '')),
                $this->sanitizeCsvCell((string) ($lead['created_by_name'] ?? '')),
                $this->sanitizeCsvCell((string) ($lead['created_at'] ?? '')),
                $this->sanitizeCsvCell((string) ($lead['updated_at'] ?? '')),
            ]);
        }

        rewind($handle);
        $csvContent = stream_get_contents($handle);
        fclose($handle);

        $filename = 'leads_export_' . date('Y-m-d') . '.csv';

        return $this->response
            ->setHeader('Content-Type', 'text/csv; charset=UTF-8')
            ->setHeader('Content-Disposition', "attachment; filename=\"{$filename}\"")
            ->setBody($csvContent);
    }

    /**
     * Protect against CSV formula injection in spreadsheet applications (Excel / Sheets).
     */
    private function sanitizeCsvCell(string $value): string
    {
        if ($value !== '' && in_array($value[0], ['=', '+', '-', '@', "\t", "\r"], true)) {
            return "'" . $value;
        }

        return $value;
    }

    private function errorResponse(int $status, string $message): ResponseInterface
    {
        return $this->response->setStatusCode($status)->setJSON([
            'success' => false,
            'message' => $message,
            'data'    => null,
        ]);
    }
}
