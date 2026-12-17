# Support Ticket Management System

A junior full-stack technical assessment project built with React, Node.js/Express, and MySQL.

## Features

### Customer
- Register and login
- JWT authentication
- Create support tickets
- View only own tickets
- Search/filter tickets
- View ticket details and comments
- Add comments

### Support Agent
- Login
- Dashboard statistics
- View all tickets
- Search/filter/sort
- Update status and priority
- Assign tickets to agents
- Add responses/comments

## Project structure

```text
support-ticket-system/
├── frontend/
├── backend/
├── database/
│   ├── schema.sql
│   └── seed.sql
├── tests/
├── postman/
│   └── Support-Ticket-System.postman_collection.json
├── .env.example
├── README.md
└── .gitignore
```

## Demo credentials

- Agent: `agent@example.com` / `password`
- Customer: `customer@example.com` / `password`

## 1. Database

Create a MySQL database and run:

```sql
SOURCE database/schema.sql;
SOURCE database/seed.sql;
```

The schema contains `users`, `tickets`, and `ticket_comments` with primary keys, foreign keys, indexes, and timestamps.

## 2. Backend

```bash
cd backend
npm install
cp .env.example .env
npm run dev
```

Default API URL: `http://localhost:5000`

## 3. Frontend

```bash
cd frontend
npm install
npm run dev
```

Default frontend URL: `http://localhost:5173`

## API

- POST `/api/auth/register`
- POST `/api/auth/login`
- GET `/api/tickets`
- POST `/api/tickets`
- GET `/api/tickets/:id`
- PUT `/api/tickets/:id`
- DELETE `/api/tickets/:id`
- GET `/api/tickets/:id/comments`
- POST `/api/tickets/:id/comments`
- GET `/api/users`

## Required assessment coverage

The implementation includes JWT authentication, role-based authorization, protected routes, parameterized MySQL queries, validation, meaningful HTTP status codes, CORS configuration, loading/error states, responsive React UI, Postman collection, and automated API tests.

## Testing

From the backend directory:

```bash
npm test
```

The tests are written with Jest and Supertest. Set a test database in `.env.test` before running them.

## Deployment

Deploy the frontend and backend separately or use a platform that supports both. Configure the production environment variables and use a remotely accessible MySQL database. Update the frontend API URL before deployment.

Never commit real passwords, database credentials, JWT secrets, or production API keys.
