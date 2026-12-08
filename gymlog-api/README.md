# GymLog API

GymLog API is a REST API for registering, consulting, updating, and removing gym training sessions. It is built with NestJS 12 and TypeScript, uses class-validator for request validation, persists data through Prisma ORM and PostgreSQL, and protects every route with API-key authorization.

## Requirements

- Node.js and npm
- PostgreSQL 16 or Docker with Docker Compose

## Environment variables

The application loads `config/.env.development` during normal execution and `config/.env.test` during test execution.

Development environment example:

```bash
NODE_ENV=development
PORT=3000
API_KEY=replace-this-with-a-development-api-key
DATABASE_URL=postgresql://gymlog_user:gymlog_password@localhost:5432/gymlog_db
```

Test environment example:

```bash
NODE_ENV=test
API_KEY=replace-this-with-a-test-api-key
DATABASE_URL=postgresql://gymlog_test_user:gymlog_test_password@localhost:9876/gymlog_test_db
```

| Variable       | Description                                                        |
| -------------- | ------------------------------------------------------------------ |
| `NODE_ENV`     | Runtime environment. Test mode selects the disposable test database. |
| `PORT`         | HTTP port used by the API. The default is `3000`.                  |
| `API_KEY`      | API key that must be sent in the `X-Api-Key` header.               |
| `DATABASE_URL` | PostgreSQL connection string used by Prisma.                       |

`API_KEY` is required during application bootstrap. `DATABASE_URL` is required for Prisma database operations.

## Getting started

Clone the repository and move into this project directory:

```bash
git clone https://github.com/joao-gustavo-silva-lima/nestjs.git
cd nestjs/gymlog-api
npm install
```

Create `config/.env.development` and start the development PostgreSQL database:

```bash
docker compose up -d
```

The Compose service exposes PostgreSQL on `localhost:5432` with the values declared in `docker-compose.yml`.

Update the database contract and start the API in watch mode:

```bash
npm run start:dev
```

The API listens on `http://localhost:3000` by default.

## Scripts

| Command              | Description                                                        |
| -------------------- | ------------------------------------------------------------------ |
| `npm run start`      | Starts the API once.                                               |
| `npm run start:dev`  | Starts the API in watch mode.                                      |
| `npm run start:debug` | Starts the API in debug and watch mode.                            |
| `npm run start:prod` | Runs the compiled application from `dist/main`.                    |
| `npm run build`      | Compiles the NestJS application into `dist`.                       |
| `npm run lint`       | Runs the Oxlint type-aware linter over source and test files.      |
| `npm run format`     | Formats TypeScript source and test files with Prettier.            |
| `npm test`           | Runs unit tests with Vitest.                                       |
| `npm run test:e2e`   | Updates the test database and runs integration tests.              |
| `npm run test:cov`   | Runs unit tests and generates coverage.                            |
| `npm run contract:emit` | Emits the generated Prisma contract artifacts.                  |

Build and run the compiled project:

```bash
npm run build
npm run start:prod
```

## Architecture

```text
src/
├── main.ts                             Nest application bootstrap
├── app.module.ts                       Root application module
├── common/
│   ├── config/configure-app.ts         Global pipes, guard, filters, and interceptors
│   ├── errors/                         Application and infrastructure errors
│   └── http/
│       ├── filters/                    HTTP exception filters
│       ├── guards/                     API-key authorization guard
│       └── interceptors/               Response timing header
├── prisma/
│   ├── contract.prisma                 Prisma 8 ORM contract
│   ├── contract.json                   Emitted database contract
│   ├── db.ts                           PostgreSQL database client
│   ├── prisma.module.ts                Prisma dependency provider
│   └── prisma.service.ts               Injectable database service
└── sessions/
    ├── sessions.controller.ts          HTTP route handlers
    ├── sessions.service.ts             Business rules
    ├── sessions.repository.ts          Prisma persistence operations
    ├── sessions.module.ts              Feature module
    ├── dtos/                           Request data and validation
    ├── interfaces/                     Repository input types
    ├── errors/domain/                  Session-specific domain errors
    ├── filters/                        Session error-to-HTTP mapping
    └── testing/fixtures/               Reusable test data
```

The application follows a modular NestJS architecture:

1. `SessionsController` receives HTTP requests and maps them to service methods.
2. `SessionsService` validates domain rules and calculates `trainingLoad`.
3. `SessionsRepository` executes the database operations.
4. `PrismaService` exposes the generated PostgreSQL database client.
5. Feature-specific filters translate domain errors into HTTP responses.

Global configuration registers validation, authorization, exception handling, and response timing for every route. Every request must include:

```http
X-Api-Key: <API_KEY>
Content-Type: application/json
```

The `X-Response-Time` response header contains the request processing time.

## Data model

### Session

| Field            | Type       | Rules                                                    |
| ---------------- | ---------- | -------------------------------------------------------- |
| `id`             | `UUID`     | Generated automatically.                                 |
| `modality`       | `enum`     | `BOXING`, `STRENGTH`, `CARDIO`, or `MOBILITY`.          |
| `durationMinutes` | `integer` | From 10 to 240 minutes.                                  |
| `intensity`      | `integer`  | From 1 to 5.                                             |
| `trainingLoad`   | `float`    | Calculated as `intensity * durationMinutes`.             |
| `performedAt`    | `datetime` | Cannot be more than five minutes in the future.          |
| `notes`          | `string`   | Optional, with a maximum of 300 characters.              |
| `createdAt`      | `datetime` | Generated automatically.                                 |

The API applies additional domain rules:

- The combined duration of all sessions performed on the same day cannot exceed 300 minutes.
- Intensity 5 cannot be combined with a duration greater than 90 minutes.
- Sessions performed more than seven days ago cannot be updated or deleted.
- Updating or creating a session recalculates `trainingLoad` when either intensity or duration changes.

## API

All routes are relative to `http://localhost:3000`.

| Method   | Path             | Description                                | Success |
| -------- | ---------------- | ------------------------------------------ | ------- |
| `POST`   | `/sessions`      | Creates a training session.                | `201`   |
| `GET`    | `/sessions`      | Lists sessions with optional filtering.    | `200`   |
| `GET`    | `/sessions/:id`  | Returns one session.                       | `200`   |
| `PATCH`  | `/sessions/:id`  | Updates an existing session.               | `200`   |
| `DELETE` | `/sessions/:id`  | Deletes an existing session.               | `204`   |

### List query parameters

| Parameter  | Type       | Rules                        | Default |
| ---------- | ---------- | ---------------------------- | ------- |
| `modality` | `enum`     | One of the session modalities. | All   |
| `page`     | `integer`  | Minimum 1.                    | `1`     |
| `limit`    | `integer`  | From 1 to 50.                | `10`    |

Example:

```http
GET /sessions?modality=STRENGTH&page=1&limit=10
X-Api-Key: <API_KEY>
```

The list response has this shape:

```json
{
  "data": [],
  "meta": {
    "page": 1,
    "limit": 10,
    "total": 0
  }
}
```

## Request examples

### Create a session

`POST /sessions`

```json
{
  "modality": "STRENGTH",
  "durationMinutes": 60,
  "intensity": 4,
  "performedAt": "2026-12-08T10:30:00.000Z",
  "notes": "Upper-body training"
}
```

The response contains the persisted session, including its generated `id`, calculated `trainingLoad`, and `createdAt`.

### Update a session

`PATCH /sessions/:id`

```json
{
  "durationMinutes": 75,
  "intensity": 3,
  "notes": "Updated upper-body training"
}
```

All fields are optional. When `durationMinutes` or `intensity` changes, `trainingLoad` is recalculated.

### Delete a session

`DELETE /sessions/:id`

A successful deletion returns `204 No Content` with an empty response body.

## Responses and errors

Validation and HTTP exceptions use a JSON response. Domain errors include the error code, request path, message, timestamp, and status code:

```json
{
  "error": "SESSION_IN_FUTURE",
  "path": "/sessions",
  "message": "performedAt must not be in the future.",
  "timestamp": "2026-12-08T10:36:24.501Z",
  "statusCode": 422
}
```

### Common status codes

| Status | Meaning                                                            |
| ------ | ------------------------------------------------------------------ |
| `400`  | The request body or query parameters fail validation.              |
| `401`  | The `X-Api-Key` header is missing or invalid.                      |
| `404`  | The requested session does not exist or the UUID is invalid.       |
| `422`  | A session violates a domain rule or cannot be mutated.              |
| `500`  | An unexpected server error occurred.                               |

## Testing

The project uses Vitest and separates isolated unit tests from database-backed integration tests.

### Unit tests

Unit tests mock the Prisma persistence layer and verify `SessionsService` business rules and repository delegation:

```bash
npm test
```

They cover session creation, not-found behavior, future dates, the 300-minute daily limit, physiological incoherence, recalculation of `trainingLoad`, and the seven-day mutation limit.

The unit test configuration includes `**/*.spec.ts` files and starts from the repository root.

### Integration tests

Integration tests start a real Nest application, configure global pipes and filters, send HTTP requests with Supertest, and use the PostgreSQL test database:

```bash
docker compose -f docker-compose.test.yml up -d
npm run test:e2e
```

The test script loads `config/.env.test`, updates the test database, and runs `**/*.e2e-spec.ts` files with Supertest. It verifies persistence, filtering and pagination, HTTP status codes, validation, domain errors, updates, and deletion.

The test database listens on `localhost:9876` and uses an isolated PostgreSQL container with a temporary filesystem. Integration tests should be run only against this disposable database.

Stop the test database after the suite:

```bash
docker compose -f docker-compose.test.yml down
```
