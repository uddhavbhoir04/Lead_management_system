<?php

namespace App\Controllers\Api;

use App\Controllers\BaseController;
use App\Filters\AuthFilter;
use App\Models\UserModel;
use CodeIgniter\HTTP\ResponseInterface;
use Firebase\JWT\JWT;

class AuthController extends BaseController
{
    /**
     * POST /api/auth/login
     */
    public function login(): ResponseInterface
    {
        $payload = $this->request->getJSON(true);
        if (! is_array($payload)) {
            $payload = $this->request->getPost();
        }

        $email    = trim((string) ($payload['email'] ?? ''));
        $password = (string) ($payload['password'] ?? '');

        $errors = [];
        if ($email === '' || ! filter_var($email, FILTER_VALIDATE_EMAIL)) {
            $errors['email'] = 'A valid email address is required.';
        }
        if ($password === '') {
            $errors['password'] = 'Password is required.';
        }

        if ($errors !== []) {
            return $this->response
                ->setStatusCode(422)
                ->setJSON([
                    'success' => false,
                    'message' => 'Validation failed.',
                    'data'    => null,
                    'errors'  => $errors,
                ]);
        }

        $userModel = new UserModel();
        $user      = $userModel->where('email', $email)->first();

        if ($user === null || ! password_verify($password, $user['password'])) {
            return $this->response
                ->setStatusCode(401)
                ->setJSON([
                    'success' => false,
                    'message' => 'Invalid email or password.',
                    'data'    => null,
                ]);
        }

        if ((int) $user['is_active'] !== 1) {
            return $this->response
                ->setStatusCode(403)
                ->setJSON([
                    'success' => false,
                    'message' => 'Your account is inactive. Please contact an administrator.',
                    'data'    => null,
                ]);
        }

        $secret = (string) env('JWT_SECRET', '');
        if ($secret === '') {
            return $this->response
                ->setStatusCode(500)
                ->setJSON([
                    'success' => false,
                    'message' => 'JWT secret is not configured on the server.',
                    'data'    => null,
                ]);
        }

        $issuedAt   = time();
        $expiration = (int) env('JWT_EXPIRATION', 3600);
        $expiresAt  = $issuedAt + $expiration;

        $tokenPayload = [
            'iss' => base_url(),
            'sub' => (int) $user['id'],
            'iat' => $issuedAt,
            'exp' => $expiresAt,
        ];

        $token = JWT::encode($tokenPayload, $secret, 'HS256');

        // Never return password hash in API responses
        $safeUser = [
            'id'        => (int) $user['id'],
            'name'      => $user['name'],
            'email'     => $user['email'],
            'role'      => $user['role'],
            'team_id'   => $user['team_id'] !== null ? (int) $user['team_id'] : null,
            'is_active' => (int) $user['is_active'],
        ];

        return $this->response
            ->setStatusCode(200)
            ->setJSON([
                'success' => true,
                'message' => 'Login successful.',
                'data'    => [
                    'token'      => $token,
                    'expires_in' => $expiration,
                    'user'       => $safeUser,
                ],
            ]);
    }

    /**
     * GET /api/auth/me
     * Protected by AuthFilter (which sets $this->request->authUser from DB).
     */
    public function me(): ResponseInterface
    {
        $user = AuthFilter::getCurrentUser();

        return $this->response
            ->setStatusCode(200)
            ->setJSON([
                'success' => true,
                'message' => 'Authenticated user retrieved.',
                'data'    => [
                    'user' => [
                        'id'        => (int) $user['id'],
                        'name'      => $user['name'],
                        'email'     => $user['email'],
                        'role'      => $user['role'],
                        'team_id'   => $user['team_id'] !== null ? (int) $user['team_id'] : null,
                        'is_active' => (int) $user['is_active'],
                    ],
                ],
            ]);
    }
}
