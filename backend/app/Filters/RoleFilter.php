<?php

namespace App\Filters;

use CodeIgniter\Filters\FilterInterface;
use CodeIgniter\HTTP\RequestInterface;
use CodeIgniter\HTTP\ResponseInterface;
use Config\Services;

class RoleFilter implements FilterInterface
{
    public function before(RequestInterface $request, $arguments = null)
    {
        $user = AuthFilter::getCurrentUser();

        if ($user === null) {
            return Services::response()
                ->setStatusCode(401)
                ->setJSON([
                    'success' => false,
                    'message' => 'Authentication is required.',
                    'data'    => null,
                ]);
        }

        $allowedRoles = is_array($arguments) ? $arguments : [];
        $userRole     = $user['role'] ?? '';

        if ($allowedRoles !== [] && ! in_array($userRole, $allowedRoles, true)) {
            return Services::response()
                ->setStatusCode(403)
                ->setJSON([
                    'success' => false,
                    'message' => 'Forbidden: you do not have permission to access this resource.',
                    'data'    => null,
                ]);
        }
    }

    public function after(RequestInterface $request, ResponseInterface $response, $arguments = null)
    {
        // No post-processing needed
    }
}
