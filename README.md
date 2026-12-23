# LeadFlow | Node.js migration

Based on [Lead_management_system](https://github.com/uddhavbhoir04/Lead_management_system) at 1212f2d. The React/Vite frontend and MySQL tables are retained. Node.js 24 and Express 5 replace the PHP application. The default build serves React and the API from one service.

## Run locally

1. Install Node.js 24 and use a MySQL 8 database. For a disposable local demo only, run database/schema_and_seed.sql on a fresh local server. It creates lead_management_system and sample accounts. Never import this demo into production.
2. Copy backend/.env.example to backend/.env. Fill in the database settings. Generate a new JWT_SECRET locally with the command below and store it privately.

```sh
node -e "console.log(require('node:crypto').randomBytes(48).toString('hex'))"
```

3. From the project root run these commands.

```sh
npm run build
npm start
```

Open http://localhost:8080/login. The local sample login is admin@lms.com with password `password`. Use only on an isolated development machine. For hot reload run `npm run dev --prefix frontend` in another terminal. The development client uses http://localhost:8080/api.

## Move an existing deployment to Render

Create a migration branch from the same source revision. Replace the old backend directory completely and copy in the files from this project, including hidden files. Keep the PHP branch available for rollback. Exclude local environment files. Review and push the migration branch to your repository.

Use a separate Node web service for staging. Leave the existing service running during verification.

| Render setting | Value |
| --- | --- |
| Root directory | Leave blank |
| Runtime | Node |
| Build command | npm run build |
| Start command | npm start |
| Health check | /api/health |
| Node version | 24.x |

Set DB_HOST, DB_PORT, DB_NAME, DB_USER and DB_PASSWORD in the Render environment. They correspond to the old database.default.hostname, port, database, username and password settings. Set DB_SSL=true for TLS and provide DB_CA if the database provider requires a custom certificate authority. Use a fresh JWT_SECRET of at least 32 characters. JWT_EXPIRATION is in seconds. Render supplies PORT. Keep VITE_API_BASE_URL unset for the combined service. If hosting the frontend separately, build it with VITE_API_BASE_URL set to the full API URL ending in /api and set FRONTEND_URL on the backend to the exact frontend origin.

Start with a private staging copy of the existing database. The app runs no migrations or seeds on startup. Check the six tables against database/schema_and_seed.sql, including unique phone keys and foreign keys. Confirm that Converted is status ID 5, that timestamps use UTC, and that existing passwords are bcrypt hashes. PHP bcrypt hashes are supported. Existing sessions require a new login. Remove or disable demo accounts before public access.

Check login for each role, compare lead counts with the old service, verify a follow-up and export, and check deep links. Back up the production database before switching. Point the new service at production only after staging passes. Route traffic to one writer at a time. To roll back, restore traffic to the original service. The schema is unchanged.

## Tests

After building, use an isolated local database loaded with the sample SQL. Copy backend/.env.example to backend/.env.test, set local credentials and a separate JWT secret, and add LMS_TEST=sample. Run `npm test` from the root with no production DB variables exported. The tests write data. Use a fresh fixture for repeatable results.

The HTTP tests cover authentication, role and team visibility, admin changes, duplicate prevention, transactional history, dashboards, CSV processing and React route fallback. The postman directory retains the original API examples. The local verification used MariaDB 11.8.9. MySQL 8 and the existing Render deployment still need staging verification.
