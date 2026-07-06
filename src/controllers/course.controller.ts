import { Request, Response, NextFunction } from "express";
import { CourseService } from "../services/course.service";
import { logger } from "../utils/logger";
import { Messages } from "../constants/messages";

const courseService = new CourseService();

export async function addCourseOffering(req: Request, res: Response, next: NextFunction) {
  try {
    logger.info("POST /add/courseOffering called with body:", req.body);
    const result = await courseService.addCourse(req.body);
    
    res.status(200).json({
      status: 200,
      message: Messages.COURSE_ADDED_SUCCESS,
      data: {
        success: {
          course_id: result.courseId,
        },
      },
    });
  } catch (error) {
    next(error);
  }
}

export async function allotCourse(req: Request, res: Response, next: NextFunction) {
  try {
    const { course_id } = req.params;
    logger.info(`POST /allot/${course_id} called`);
    
    const { courseName, registrations } = await courseService.allotCourse(course_id);
    
    // Map registrations list to output format: sorted employee list
    const employeeList = registrations.map((reg) => ({
      registration_id: reg.registrationId,
      email: reg.email,
      course_name: courseName,
      course_id: reg.courseId,
      status: reg.status,
    }));

    res.status(200).json({
      status: 200,
      message: Messages.ALLOT_SUCCESS,
      data: {
        success: employeeList,
      },
    });
  } catch (error) {
    next(error);
  }
}
