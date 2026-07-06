# Course Scheduling Backend

This repository contains the backend implementation for the Course Scheduling Assignment. It is built with Node.js, Express, and TypeScript, focusing on production-ready design principles, clean code architecture, and robust input validation.

## Architecture & Features

This codebase was explicitly refactored to align with senior-level production best practices:

- **TypeScript & Express API**: Strongly-typed routes, controllers, and services.
- **DynamoDB Single Table Design**: Models map course metadata and registrations cleanly using an Adjacency List pattern (`PK=COURSE#<id>`) preventing the need for complex global secondary indexes and enabling fast single-query lookups.
- **Robust Validation Utilities**: Strict input validations enforce specific rules:
  - Dates must match real calendar days using the exact `DDMMYYYY` pattern.
  - Names cannot contain numbers or special characters.
  - Emails must conform to standard regular expressions.
  - Number fields (like employee minimums/maximums) enforce logical bounds.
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
