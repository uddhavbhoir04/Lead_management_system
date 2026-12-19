<?php

namespace App\Models;

use CodeIgniter\Model;

class LeadModel extends Model
{
    protected $table            = 'leads';
    protected $primaryKey       = 'id';
    protected $useAutoIncrement = true;
    protected $returnType       = 'array';
    protected $useSoftDeletes   = true;
    protected $allowedFields    = [
        'name',
        'country_code',
        'phone',
        'source_id',
        'status_id',
        'created_by',
    ];

    protected $useTimestamps = true;
    protected $createdField  = 'created_at';
    protected $updatedField  = 'updated_at';
    protected $deletedField  = 'deleted_at';

    protected $beforeInsert = ['normalizePhoneData'];
    protected $beforeUpdate = ['normalizePhoneData'];

    protected $validationRules = [
        'name'         => 'required|min_length[2]|max_length[150]',
        'country_code' => 'required|max_length[10]',
        'phone'        => 'required|min_length[5]|max_length[20]',
        'source_id'    => 'required|is_natural_no_zero',
        'status_id'    => 'required|is_natural_no_zero',
        'created_by'   => 'required|is_natural_no_zero',
    ];

    /**
     * Normalize country code to "+<digits>" (for example, " 91 " -> "+91").
     */
    public static function normalizeCountryCode(string $countryCode): string
    {
        $digits = preg_replace('/\D+/', '', trim($countryCode));

        return $digits !== '' ? '+' . $digits : '+91';
    }

    /**
     * Normalize phone number by removing spaces, dashes, brackets, and non-digit characters.
     */
    public static function normalizePhone(string $phone): string
    {
        return preg_replace('/\D+/', '', trim($phone));
    }

    /**
     * Automatically normalize phone and country_code before inserting or updating a lead.
     */
    protected function normalizePhoneData(array $data): array
    {
        if (isset($data['data']['country_code'])) {
            $data['data']['country_code'] = self::normalizeCountryCode((string) $data['data']['country_code']);
        }

        if (isset($data['data']['phone'])) {
            $data['data']['phone'] = self::normalizePhone((string) $data['data']['phone']);
        }

        return $data;
    }

    /**
     * Find a lead by normalized country_code + phone, including soft-deleted leads.
     */
    public function findByPhoneIncludingDeleted(string $countryCode, string $phone): ?array
    {
        $normalizedCode  = self::normalizeCountryCode($countryCode);
        $normalizedPhone = self::normalizePhone($phone);

        return $this->withDeleted()
            ->where('country_code', $normalizedCode)
            ->where('phone', $normalizedPhone)
            ->first();
    }

    /**
     * Create a lead after normalizing phone data and checking for duplicates (including soft-deleted leads).
     *
     * @return array{success: bool, status: int, message: string, id?: int}
     */
    public function createLeadWithDuplicateCheck(array $data): array
    {
        $countryCode = self::normalizeCountryCode((string) ($data['country_code'] ?? '+91'));
        $phone       = self::normalizePhone((string) ($data['phone'] ?? ''));

        $existing = $this->findByPhoneIncludingDeleted($countryCode, $phone);

        if ($existing !== null) {
            if ($existing['deleted_at'] !== null) {
                return [
                    'success' => false,
                    'status'  => 409,
                    'message' => "A deleted lead with phone {$countryCode} {$phone} already exists. Restore the existing record instead of creating a duplicate.",
                ];
            }

            return [
                'success' => false,
                'status'  => 409,
                'message' => "A lead with phone {$countryCode} {$phone} already exists.",
            ];
        }

        $data['country_code'] = $countryCode;
        $data['phone']        = $phone;

        $leadId = $this->insert($data, true);

        if ($leadId === false) {
            return [
                'success' => false,
                'status'  => 422,
                'message' => implode(' ', $this->errors()),
            ];
        }

        return [
            'success' => true,
            'status'  => 201,
            'message' => 'Lead created successfully.',
            'id'      => (int) $leadId,
        ];
    }
}
