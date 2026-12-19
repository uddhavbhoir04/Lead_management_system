<?php

use CodeIgniter\Router\RouteCollection;

/**
 * @var RouteCollection $routes
 */
$routes->group('api', ['namespace' => 'App\Controllers\Api'], static function ($routes) {
    // Handle CORS preflight OPTIONS requests for all API routes
    $routes->options('(:any)', static fn () => service('response')->setStatusCode(204));

    // Public health check and login endpoints
    $routes->get('health', 'HealthController::index');
    $routes->post('auth/login', 'AuthController::login');

    // Protected authentication endpoint (requires valid Bearer JWT)
    $routes->get('auth/me', 'AuthController::me', ['filter' => 'auth']);

    // Role-scoped Dashboard (Phase 7)
    $routes->get('dashboard', 'DashboardController::index', ['filter' => 'auth']);

    // Authenticated lookup endpoints for all roles (admin, manager, user)
    $routes->group('lookup', ['filter' => 'auth'], static function ($routes) {
        $routes->get('sources', 'SourceController::lookup');
        $routes->get('statuses', 'StatusController::lookup');
        $routes->get('users', 'LeadController::lookupCreators');
    });

    // Lead Management CRUD & CSV Import/Export
    $routes->group('leads', ['filter' => 'auth'], static function ($routes) {
        // Static CSV routes registered BEFORE dynamic (:num) routes
        $routes->post('import', 'LeadCsvController::import', ['filter' => 'role:admin,manager']);
        $routes->get('export', 'LeadCsvController::export', ['filter' => 'role:admin,manager']);
        $routes->get('import-template', 'LeadCsvController::template', ['filter' => 'role:admin,manager']);

        $routes->get('/', 'LeadController::index');
        $routes->post('/', 'LeadController::create');
        $routes->get('(:num)', 'LeadController::show/$1');
        $routes->put('(:num)', 'LeadController::update/$1');
        $routes->delete('(:num)', 'LeadController::delete/$1');

        // Follow-ups & immutable lead history (Phase 6)
        $routes->post('(:num)/follow-ups', 'FollowUpController::create/$1');
        $routes->get('(:num)/history', 'FollowUpController::history/$1');
    });

    // Admin-only management APIs
    $routes->group('admin', ['filter' => ['auth', 'role:admin']], static function ($routes) {
        $routes->get('ping', static function () {
            return service('response')->setJSON([
                'success' => true,
                'message' => 'Admin access verified.',
                'data'    => null,
            ]);
        });

        // Users
        $routes->get('users', 'UserController::index');
        $routes->post('users', 'UserController::create');
        $routes->put('users/(:num)', 'UserController::update/$1');
        $routes->patch('users/(:num)/status', 'UserController::toggleStatus/$1');

        // Teams
        $routes->get('teams', 'TeamController::index');
        $routes->post('teams', 'TeamController::create');
        $routes->put('teams/(:num)', 'TeamController::update/$1');
        $routes->post('teams/(:num)/members', 'TeamController::assignMember/$1');

        // Sources
        $routes->get('sources', 'SourceController::index');
        $routes->post('sources', 'SourceController::create');
        $routes->put('sources/(:num)', 'SourceController::update/$1');
        $routes->patch('sources/(:num)/status', 'SourceController::toggleStatus/$1');
        $routes->delete('sources/(:num)', 'SourceController::delete/$1');

        // Statuses
        $routes->get('statuses', 'StatusController::index');
        $routes->post('statuses', 'StatusController::create');
        $routes->put('statuses/(:num)', 'StatusController::update/$1');
        $routes->patch('statuses/(:num)/status', 'StatusController::toggleStatus/$1');
        $routes->delete('statuses/(:num)', 'StatusController::delete/$1');
    });
});
