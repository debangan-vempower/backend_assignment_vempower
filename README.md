# Backend Assignment: Course Scheduling Backend

This repository contains the backend implementation for the Course Scheduling Assignment. It is built with Node.js, Express, and TypeScript, focusing on production-ready design principles, clean code architecture, and robust input validation.

## Architecture Overview

The system is built using a layered architecture pattern to ensure separation of concerns, testability, and scalability. 

- **Controllers:** Handle HTTP requests and responses, passing validated data to the services.
- **Services:** Contain the core business logic, orchestrating calls between validation utilities and repositories.
- **Repositories:** Manage direct interactions with the database (DynamoDB), encapsulating data access logic.
- **Models:** Define the data structures and keys used in the database.

### Data Flow Diagram

```mermaid
graph TD
    Client([Client]) -->|HTTP POST| Router[Express Router]
    Router --> Controller[Controller Layer]
    Controller -->|Delegates Logic| Service[Service Layer]
    Service -->|Uses| Validation[Validators & Constants]
    Service -->|Data Access| Repository[Repository Layer]
    Repository -->|Reads/Writes| DB[(DynamoDB Single Table)]
```

## DynamoDB Single Table Design

The database leverages an Adjacency List pattern for fast, single-query lookups without requiring complex Global Secondary Indexes (GSIs).

- **Course Entity:**
  - `PK`: `COURSE#<courseId>`
  - `SK`: `COURSE#<courseId>`
- **Registration Entity:**
  - `PK`: `COURSE#<courseId>`
  - `SK`: `REGISTRATION#<registrationId>`

```mermaid
erDiagram
    COURSE ||--o{ REGISTRATION : "has many"
    COURSE {
        string PK "COURSE#<courseId>"
        string SK "COURSE#<courseId>"
        string courseId
        string courseName
        number minEmployees
        number maxEmployees
        string status
    }
    REGISTRATION {
        string PK "COURSE#<courseId>"
        string SK "REGISTRATION#<registrationId>"
        string registrationId
        string employeeName
        string email
        string status
    }
```

## Project Structure

```text
src/
├── app.ts                  # Express application setup and global error handler
├── server.ts               # Server entry point
├── constants/              # Centralized strings and configurations
│   ├── errors.ts           # Error codes and centralized error messages
│   ├── messages.ts         # Success and API response messages
│   └── status.ts           # Standardized status codes
├── controllers/            # Request handlers
│   ├── course.controller.ts
│   └── registration.controller.ts
├── database/               # Database connection and data access layer
│   ├── dynamodb.ts         # DynamoDB client configuration
│   ├── local-db-server.ts  # Dynalite local database setup for testing
│   ├── course.repository.ts
│   └── registration.repository.ts
├── models/                 # Data structures and ID generators
│   ├── course.model.ts
│   └── registration.model.ts
├── routes/                 # API endpoint definitions
│   ├── course.routes.ts
│   └── index.ts
├── services/               # Core business logic
│   ├── course.service.ts
│   └── registration.service.ts
└── utils/                  # Helper utilities
    ├── errors.ts           # Custom error classes
    ├── logger.ts           # Application logging
    ├── validators.ts       # Input validation logic
    └── test-api.ts         # Integration test suite
```

## Key Features & Best Practices

- **Robust Validation Utilities**: Strict input validations enforce specific rules:
  - Dates must match real calendar days using the exact `DDMMYYYY` pattern.
  - Names cannot contain numbers or special characters.
  - Emails must conform to standard regular expressions.
  - Number fields enforce logical bounds.
- **Centralized Constants**: All user-facing error messages, validation rejections, success messages, and status codes are fully extracted into centralized constant modules. This prevents typo bugs and significantly increases maintainability and logging observability.
- **Duplicate Prevention**: Idempotency is enforced. Repeat requests (e.g., trying to cancel a registration that is already canceled) intelligently return a `400 Bad Request` with an `ALREADY_CANCELLED` message rather than blindly processing logic over again.

## Setup & Installation

Follow these instructions to set up the project locally.

### Prerequisites
- Node.js (v18 or higher recommended)
- npm or yarn

### 1. Install Dependencies
Navigate into the project directory and install the required modules:
```bash
npm install
```

### 2. Environment Setup
Create a `.env` file in the root directory (if needed for custom variables). The project is configured to run smoothly with default local development environments. 

### 3. Running the Server
To start the development server using `ts-node` or `nodemon`:
```bash
npm run dev
```

To build and run in production:
```bash
npm run build
npm start
```

## Running Tests

An integration test suite is included in the project to verify API endpoints, data validation rules, limits, and DynamoDB behavior using a local mock.

```bash
npm run test-api
```
This runs the full suite ensuring all endpoints respond with the strict criteria required by the assignment guidelines.
