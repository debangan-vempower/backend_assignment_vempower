# Project Progress: Course Management System API

## Milestone 1: Planning and Setup
- Designed a single-table layout using a DynamoDB table named `CourseManagement`.
- Keys configured as Partition Key (`PK`) and Sort Key (`SK`) to enable rich indexing of both courses and registrations.
- Configured a Global Secondary Index (`GSI1`) with GSI Partition Key = `SK` and GSI Sort Key = `PK` to allow efficient retrieval of registration records by `registration_id` alone.
- Defined a clean architecture separation: `Routes -> Controllers -> Services -> Database/Repository`.

## Milestone 2: Database Initialization & Server Setup
- Installed Express, AWS SDK v3 (client-dynamodb and lib-dynamodb), dotenv, cors, typescript, and ts-node-dev.
- Implemented `dynalite` JavaScript-based DynamoDB emulator integration to run the database server programmatically on port 8000.
- Implemented `src/database/setup.ts` to automatically bootstrap the table and GSI on server startup.
- Implemented custom TS declarations at `src/types/dynalite.d.ts` and triple-slash references to ensure smooth type-checking during compilation.

## Milestone 3: Model and Business Logic Implementation
- Created entities for Courses and Registrations in `src/models/`.
- Built Course and Registration repositories in `src/database/` to isolate DynamoDB read/write concerns.
- Implemented core validation and business logic (capacity checks, combination uniqueness checks, and cancellation state checks) in `src/services/`.
- Mapped HTTP requests and error bubbles to appropriate controllers in `src/controllers/`.

## Milestone 4: Routes & Error Handling
- Exposed the following endpoints in `src/routes/`:
  - `POST /add/courseOffering`
  - `POST /add/register/:course_id`
  - `POST /allot/:course_id`
  - `POST /cancel/:registration_id`
- Set up a global Express error-handler in `src/app.ts` to intercept `AppError` subclasses and report proper errors like `COURSE_FULL_ERROR`.

## Milestone 5: Verification & Testing
- Developed an automated integration test script in `src/utils/test-api.ts`.
- The script automatically spins up the in-memory emulator, initializes schemas, boots the Express server on port 3005, runs 8 sequential test scenarios, asserts the results, and shuts down cleanly.
- Tests executed successfully with zero failures:
  1. Add Course Offering (Success case)
  2. Register Employees & Seat Limit check (returns `COURSE_FULL_ERROR` on 4th registration)
  3. Duplicate Registration check (rejects duplicate combinations)
  4. Cancel Registration before Allotment (returns `CANCEL_ACCEPTED`)
  5. Seat release (re-register Dave successfully after Charlie cancels)
  6. Course Allotment confirm (successfully confirms registrations and returns them sorted by registration ID)
  7. Cancel Registration after Allotment (returns `CANCEL_REJECTED`)
  8. Course Allotment cancellation (registers < min_employees results in `COURSE_CANCELED`)

---

## DynamoDB Single Table Schema Details

### Main Table Keys
- **Partition Key (PK)**: `String` (Format: `COURSE#<COURSE_ID>`)
- **Sort Key (SK)**: `String` (Format: `DETAIL` or `REGISTRATION#<REGISTRATION_ID>`)

### Global Secondary Index (GSI1)
- **Index Name**: `GSI1`
- **GSI Partition Key (SK)**: `String`
- **GSI Sort Key (PK)**: `String`

### Key Mappings

#### 1. Course Item
- **PK**: `COURSE#OFFERING-<COURSE-NAME>-<INSTRUCTOR>`
- **SK**: `DETAIL`
- **Attributes**:
  - `courseId` (String)
  - `courseName` (String)
  - `instructorName` (String)
  - `startDate` (String)
  - `minEmployees` (Number)
  - `maxEmployees` (Number)
  - `status` (String: `PENDING` | `CONFIRMED` | `COURSE_CANCELED`)
  - `registeredCount` (Number)

#### 2. Registration Item
- **PK**: `COURSE#OFFERING-<COURSE-NAME>-<INSTRUCTOR>`
- **SK**: `REGISTRATION#<EMPLOYEE-NAME>-OFFERING-<COURSE-NAME>-<INSTRUCTOR>`
- **Attributes**:
  - `registrationId` (String)
  - `courseId` (String)
  - `employeeName` (String)
  - `email` (String)
  - `status` (String: `ACCEPTED` | `CONFIRMED` | `CANCELLED` | `COURSE_CANCELED`)

---

## Errors and Fixes

1. **TS7016 Compilation Error**: `Could not find a declaration file for module 'dynalite'`
   - **Fix**: Created declaration module inside `src/types/dynalite.d.ts` and added a triple-slash reference `/// <reference path="../types/dynalite.d.ts" />` to `local-db-server.ts`.
2. **DynamoDB Connection Failure**: Connection refused on port 8000 during initial DB setup command.
   - **Fix**: Added programmatic database server launch in `setup.ts` and `server.ts` to spin up `dynalite` automatically on startup if port 8000 is free and the endpoint is localhost.
