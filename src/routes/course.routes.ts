import { Router } from "express";
import { addCourseOffering, allotCourse } from "../controllers/course.controller";
import { registerEmployee, cancelRegistration } from "../controllers/registration.controller";

const router = Router();

// 1. Add course offering
router.post("/add/courseOffering", addCourseOffering);

// 2. Register employee for course
router.post("/add/register/:course_id", registerEmployee);

// 3. Course allotment
router.post("/allot/:course_id", allotCourse);

// 4. Cancel registration
router.post("/cancel/:registration_id", cancelRegistration);

export default router;
