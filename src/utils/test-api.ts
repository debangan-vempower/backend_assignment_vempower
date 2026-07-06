import app from "../app";
import { setupDatabase } from "../database/setup";
import { stopLocalDb } from "../database/local-db-server";
import { logger } from "./logger";
import http from "http";

const PORT = 3005;
const BASE_URL = `http://localhost:${PORT}`;

async function runTests() {
  logger.info("Starting integration tests...");

  // 1. Setup database and start Express server
  await setupDatabase();
  const server = http.createServer(app);
  await new Promise<void>((resolve) => server.listen(PORT, resolve));
  logger.info(`Test server listening on port ${PORT}`);

  let failedTests = 0;

  const assert = (condition: boolean, message: string) => {
    if (!condition) {
      logger.error(`ASSERTION FAILED: ${message}`);
      failedTests++;
    } else {
      logger.info(`PASS: ${message}`);
    }
  };

  try {
    // ==========================================
    // TEST 1: Add Course Offering
    // ==========================================
    logger.info("\n--- Running Test 1: Add Course Offering ---");
    const courseRes1 = await fetch(`${BASE_URL}/add/courseOffering`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        course_name: "Intro to AWS",
        instructor_name: "John Doe",
        start_date: "01072026",
        min_employees: 2,
        max_employees: 3,
      }),
    });
    
    assert(courseRes1.status === 200, `Status code should be 200, got ${courseRes1.status}`);
    const courseData1 = await courseRes1.json();
    assert(courseData1.status === 200, `Expected status 200 in JSON, got ${courseData1.status}`);
    assert(courseData1.message === "course added successfully", `Expected message "course added successfully", got "${courseData1.message}"`);
    assert(courseData1.data?.success?.course_id === "OFFERING-Intro to AWS-John Doe", `Expected course_id OFFERING-Intro to AWS-John Doe, got ${courseData1.data?.success?.course_id}`);

    // ==========================================
    // TEST 2: Register Employees & Seat Check
    // ==========================================
    logger.info("\n--- Running Test 2: Register Employees ---");
    
    // Alice
    const regResAlice = await fetch(`${BASE_URL}/add/register/OFFERING-Intro to AWS-John Doe`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        employee_name: "Alice",
        email: "alice@example.com",
        course_id: "OFFERING-Intro to AWS-John Doe",
      }),
    });
    assert(regResAlice.status === 200, `Alice status should be 200, got ${regResAlice.status}`);
    const regDataAlice = await regResAlice.json();
    assert(regDataAlice.status === 200, `Alice payload status should be 200`);
    assert(regDataAlice.data?.success?.registration_id === "Alice-OFFERING-Intro to AWS-John Doe", `Alice reg ID mismatch`);
    assert(regDataAlice.data?.success?.status === "ACCEPTED", `Alice status should be ACCEPTED`);

    // Bob
    const regResBob = await fetch(`${BASE_URL}/add/register/OFFERING-Intro to AWS-John Doe`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        employee_name: "Bob",
        email: "bob@example.com",
        course_id: "OFFERING-Intro to AWS-John Doe",
      }),
    });
    assert(regResBob.status === 200, `Bob status should be 200`);
    const regDataBob = await regResBob.json();
    assert(regDataBob.status === 200, `Bob payload status should be 200`);

    // Charlie (3rd register, fills course capacity to max 3)
    const regResCharlie = await fetch(`${BASE_URL}/add/register/OFFERING-Intro to AWS-John Doe`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        employee_name: "Charlie",
        email: "charlie@example.com",
        course_id: "OFFERING-Intro to AWS-John Doe",
      }),
    });
    assert(regResCharlie.status === 200, `Charlie status should be 200`);

    // Dave (4th register, expects COURSE_FULL_ERROR)
    const regResDave = await fetch(`${BASE_URL}/add/register/OFFERING-Intro to AWS-John Doe`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        employee_name: "Dave",
        email: "dave@example.com",
        course_id: "OFFERING-Intro to AWS-John Doe",
      }),
    });
    assert(regResDave.status === 400, `Dave status should be 400 (Course Full)`);
    const regDataDave = await regResDave.json();
    assert(regDataDave.status === 400, `Dave payload status should be 400`);
    assert(regDataDave.message === "COURSE_FULL_ERROR", `Expected COURSE_FULL_ERROR`);
    assert(regDataDave.data?.failure?.Message === "cannot register for course, course is full", `Expected specific failure message`);

    // ==========================================
    // TEST 3: Duplicate Registration Validation
    // ==========================================
    logger.info("\n--- Running Test 3: Duplicate Registrations ---");
    
    // Duplicate Name & Email
    const regResDup = await fetch(`${BASE_URL}/add/register/OFFERING-Intro to AWS-John Doe`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        employee_name: "Alice",
        email: "alice@example.com",
        course_id: "OFFERING-Intro to AWS-John Doe",
      }),
    });
    assert(regResDup.status === 400, `Duplicate registration status should be 400`);

    // ==========================================
    // TEST 4: Cancel Registration Before Allotment
    // ==========================================
    logger.info("\n--- Running Test 4: Cancel Registration (Before Allotment) ---");
    
    const cancelResCharlie = await fetch(`${BASE_URL}/cancel/Charlie-OFFERING-Intro to AWS-John Doe`, {
      method: "POST",
    });
    assert(cancelResCharlie.status === 200, `Cancel status should be 200`);
    const cancelDataCharlie = await cancelResCharlie.json();
    assert(cancelDataCharlie.status === 200, `Expected payload status 200`);
    assert(cancelDataCharlie.message === "successfully cancelled registration for Intro to AWS", `Expected successfully cancelled registration...`);
    assert(cancelDataCharlie.data?.success?.status === "CANCEL_ACCEPTED", `Expected CANCEL_ACCEPTED`);

    // ==========================================
    // TEST 4b: Duplicate Cancel Registration
    // ==========================================
    logger.info("\n--- Running Test 4b: Duplicate Cancel Registration ---");
    
    const dupCancelResCharlie = await fetch(`${BASE_URL}/cancel/Charlie-OFFERING-Intro%20to%20AWS-John%20Doe`, {
      method: "POST",
    });
    assert(dupCancelResCharlie.status === 400, `Duplicate cancel status should be 400, got ${dupCancelResCharlie.status}`);
    const dupCancelDataCharlie = await dupCancelResCharlie.json();
    assert(dupCancelDataCharlie.status === 400, `Expected payload status 400`);
    assert(dupCancelDataCharlie.message === "ALREADY_CANCELLED", `Expected message "ALREADY_CANCELLED"`);

    // ==========================================
    // TEST 5: Register Dave (Free seat now available)
    // ==========================================
    logger.info("\n--- Running Test 5: Register Dave after Cancellation ---");
    
    const regResDave2 = await fetch(`${BASE_URL}/add/register/OFFERING-Intro to AWS-John Doe`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        employee_name: "Dave",
        email: "dave@example.com",
        course_id: "OFFERING-Intro to AWS-John Doe",
      }),
    });
    assert(regResDave2.status === 200, `Dave registration after cancel should be 200`);
    const regDataDave2 = await regResDave2.json();
    assert(regDataDave2.data?.success?.status === "ACCEPTED", `Dave status should be ACCEPTED`);

    // ==========================================
    // TEST 6: Course Allotment (Successful confirmation)
    // ==========================================
    logger.info("\n--- Running Test 6: Course Allotment (Confirmed) ---");
    
    const allotRes = await fetch(`${BASE_URL}/allot/OFFERING-Intro to AWS-John Doe`, {
      method: "POST",
    });
    assert(allotRes.status === 200, `Allotment status should be 200`);
    const allotResponse = await allotRes.json();
    
    assert(allotResponse.status === 200, `Allotment payload status should be 200`);
    assert(allotResponse.message === "successfully allotted course to registered employees", `Allotment payload message mismatch`);
    
    const successList = allotResponse.data?.success;
    assert(Array.isArray(successList), "Allotment response success should be an array");
    assert(successList.length === 3, `Expected 3 confirmed registrations, got ${successList.length}`);
    
    // Verify sorting by registration ID: Alice, Bob, Dave
    assert(successList[0].registration_id === "Alice-OFFERING-Intro to AWS-John Doe", `Expected Alice first`);
    assert(successList[1].registration_id === "Bob-OFFERING-Intro to AWS-John Doe", `Expected Bob second`);
    assert(successList[2].registration_id === "Dave-OFFERING-Intro to AWS-John Doe", `Expected Dave third`);
    
    assert(successList[0].status === "CONFIRMED", "Alice status should be CONFIRMED");
    assert(successList[1].status === "CONFIRMED", "Bob status should be CONFIRMED");
    assert(successList[2].status === "CONFIRMED", "Dave status should be CONFIRMED");

    // ==========================================
    // TEST 7: Cancel Registration After Allotment
    // ==========================================
    logger.info("\n--- Running Test 7: Cancel Registration (After Allotment) ---");
    
    const cancelResAlice = await fetch(`${BASE_URL}/cancel/Alice-OFFERING-Intro to AWS-John Doe`, {
      method: "POST",
    });
    assert(cancelResAlice.status === 200, `Cancel status should be 200`);
    const cancelDataAlice = await cancelResAlice.json();
    assert(cancelDataAlice.status === 200, `Expected payload status 200`);
    assert(cancelDataAlice.message === "Cancel registration unsuccessfull", `Expected "Cancel registration unsuccessfull"`);
    assert(cancelDataAlice.data?.success?.status === "CANCEL_REJECTED", `Expected CANCEL_REJECTED`);

    // ==========================================
    // TEST 8: Course Allotment (Cancellation case)
    // ==========================================
    logger.info("\n--- Running Test 8: Course Allotment (Cancelled due to low registration) ---");
    
    // Create new course requiring min 3
    await fetch(`${BASE_URL}/add/courseOffering`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        course_name: "Advanced JS",
        instructor_name: "Jane Smith",
        start_date: "01082026",
        min_employees: 3,
        max_employees: 5,
      }),
    });

    // Register Eve & Frank (2 employees < 3 min limit)
    await fetch(`${BASE_URL}/add/register/OFFERING-Advanced JS-Jane Smith`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        employee_name: "Eve",
        email: "eve@example.com",
        course_id: "OFFERING-Advanced JS-Jane Smith",
      }),
    });
    await fetch(`${BASE_URL}/add/register/OFFERING-Advanced JS-Jane Smith`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        employee_name: "Frank",
        email: "frank@example.com",
        course_id: "OFFERING-Advanced JS-Jane Smith",
      }),
    });

    // Allot
    const allotRes2 = await fetch(`${BASE_URL}/allot/OFFERING-Advanced JS-Jane Smith`, {
      method: "POST",
    });
    assert(allotRes2.status === 200, `Allotment status should be 200`);
    const allotResponse2 = await allotRes2.json();
    assert(allotResponse2.status === 200, `Allotment payload status should be 200`);
    
    const successList2 = allotResponse2.data?.success;
    assert(successList2.length === 2, `Expected 2 cancelled registrations`);
    assert(successList2[0].status === "COURSE_CANCELED", "Eve status should be COURSE_CANCELED");
    assert(successList2[1].status === "COURSE_CANCELED", "Frank status should be COURSE_CANCELED");

    // ==========================================
    // FINALIZE
    // ==========================================
    if (failedTests === 0) {
      logger.info("\n🎉 ALL TESTS PASSED SUCCESSFULLY!");
    } else {
      logger.error(`\n❌ ${failedTests} assertions failed.`);
    }

  } catch (error) {
    logger.error("Error occurred during integration tests:", error);
    failedTests++;
  } finally {
    // Stop server and database
    server.close();
    await stopLocalDb();
    logger.info("Test server and database shut down.");
    process.exit(failedTests > 0 ? 1 : 0);
  }
}

runTests();
