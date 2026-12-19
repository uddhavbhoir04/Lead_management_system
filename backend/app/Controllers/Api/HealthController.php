<?php

namespace App\Controllers\Api;

use App\Controllers\BaseController;
use CodeIgniter\HTTP\ResponseInterface;

class HealthController extends BaseController
{
    public function index(): ResponseInterface
    {
        return $this->response
            ->setStatusCode(200)
            ->setJSON([
                'success' => true,
                'message' => 'Lead Management System API is running.',
                'data'    => [
                    'status'    => 'ok',
                    'timestamp' => date('c'),
                ],
            ]);
    }
}
