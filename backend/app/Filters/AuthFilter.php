<?php

namespace App\Filters;

use App\Models\UserModel;
use CodeIgniter\Filters\FilterInterface;
use CodeIgniter\HTTP\RequestInterface;
use CodeIgniter\HTTP\ResponseInterface;
use Config\Services;
use Firebase\JWT\ExpiredException;
use Firebase\JWT\JWT;
use Firebase\JWT\Key;
use Throwable;

class AuthFilter implements FilterInterface
{
    private static ?array $currentUser = null;

    public static function getCurrentUser(): ?array
    {
        return self::$currentUser;
    }

    public function before(RequestInterface $request, $arguments = null)
    {
        self::$currentUser = null;
        $authHeader        = $request->getHeaderLine('Authorization');

        if (! preg_match('/^Bearer\s+(.+)$/i', $authHeader, $matches)) {
            return $this->unauthorizedResponse('Authentication token is missing.');
        }

        $token  = trim($matches[1]);
        $secret = (string) env('JWT_SECRET', '');

        if ($secret === '') {
            return Services::response()
                ->setStatusCode(500)
                ->setJSON([
                    'success' => false,
                    'message' => 'JWT secret is not configured on the server.',
                    'data'    => null,
                ]);
        }

        try {
            $decoded = JWT::decode($token, new Key($secret, 'HS256'));
        } catch (ExpiredException $e) {
            return $this->unauthorizedResponse('Session expired. Please log in again.');
        } catch (Throwable $e) {
            return $this->unauthorizedResponse('Invalid authentication token.');
        }

        $userId = isset($decoded->sub) ? (int) $decoded->sub : 0;
        if ($userId <= 0) {
            return $this->unauthorizedResponse('Invalid token payload.');
        }

        // Always fetch the latest user record from the database
        $userModel = new UserModel();
        $user      = $userModel->find($userId);

        if ($user === null || (int) $user['is_active'] !== 1) {
            return $this->unauthorizedResponse('Account is inactive or no longer exists.');
        }

        // Never expose password hash downstream
        unset($user['password']);

        // Attach current DB user (with current role and team_id) without dynamic properties
        self::$currentUser = $user;
    }

    public function after(RequestInterface $request, ResponseInterface $response, $arguments = null)
    {
        // No post-processing needed
    }

    private function unauthorizedResponse(string $message): ResponseInterface
    {
        return Services::response()
            ->setStatusCode(401)
            ->setJSON([
                'success' => false,
                'message' => $message,
                'data'    => null,
            ]);
    }
}
