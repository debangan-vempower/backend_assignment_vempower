import { CourseRepository } from "../database/course.repository";
import { RegistrationRepository } from "../database/registration.repository";
import { Course, CourseCreateInput, generateCourseId, getCoursePK, getCourseSK } from "../models/course.model";
import { Registration } from "../models/registration.model";
import { BadRequestError, NotFoundError } from "../utils/errors";
import { logger } from "../utils/logger";
import { isValidName, isValidDate } from "../utils/validators";
import { ErrorCodes, ErrorMessages } from "../constants/errors";
import { StatusCodes } from "../constants/status";

export class CourseService {
  private courseRepo = new CourseRepository();
  private registrationRepo = new RegistrationRepository();

  /**
   * Add a new course offering.
   */
  async addCourse(input: CourseCreateInput): Promise<Course> {
    const { course_name, instructor_name, start_date, min_employees, max_employees } = input;

    // Validation using utility functions
    if (!isValidName(course_name) || !isValidName(instructor_name)) {
      throw new BadRequestError(
        ErrorCodes.INPUT_DATA_ERROR,
        ErrorCodes.INPUT_DATA_ERROR,
        {
          failure: { Message: ErrorMessages.COURSE_INSTRUCTOR_NAME_INVALID }
        }
      );
    }

    if (!isValidDate(start_date)) {
      throw new BadRequestError(
        ErrorCodes.INPUT_DATA_ERROR,
        ErrorCodes.INPUT_DATA_ERROR,
        {
          failure: { Message: ErrorMessages.DATE_FORMAT_INVALID }
        }
      );
    }

    if (
      min_employees === undefined || min_employees === null || isNaN(Number(min_employees)) ||
      max_employees === undefined || max_employees === null || isNaN(Number(max_employees))
    ) {
      throw new BadRequestError(
        ErrorCodes.INPUT_DATA_ERROR,
        ErrorCodes.INPUT_DATA_ERROR,
        {
          failure: { Message: ErrorMessages.MIN_MAX_EMPLOYEES_INVALID }
        }
      );
    }

    const minEmp = Number(min_employees);
    const maxEmp = Number(max_employees);

    if (minEmp <= 0) {
      throw new BadRequestError(
        ErrorCodes.INPUT_DATA_ERROR,
        ErrorCodes.INPUT_DATA_ERROR,
        {
          failure: { Message: ErrorMessages.MIN_EMPLOYEES_ZERO }
        }
      );
    }
    if (maxEmp < minEmp) {
      throw new BadRequestError(
        ErrorCodes.INPUT_DATA_ERROR,
        ErrorCodes.INPUT_DATA_ERROR,
        {
          failure: { Message: ErrorMessages.MAX_LESS_THAN_MIN }
        }
      );
    }

    const courseId = generateCourseId(course_name, instructor_name);

    const course: Course = {
      PK: getCoursePK(courseId),
      SK: getCourseSK(courseId),
      courseId,
      courseName: course_name.trim().replace(/\s+/g, ' '),
      instructorName: instructor_name.trim().replace(/\s+/g, ' '),
      startDate: start_date.trim(),
      minEmployees: minEmp,
      maxEmployees: maxEmp,
      status: StatusCodes.PENDING as any,
      registeredCount: 0,
      createdAt: new Date().toISOString(),
    };

    try {
      await this.courseRepo.saveCourse(course);
      return course;
    } catch (error: any) {
      throw new BadRequestError(error.message || ErrorMessages.COURSE_CREATION_FAILED);
    }
  }

  /**
   * Allot a course.
   * Confirms registrations if active registration count >= min_employees.
   * Otherwise, cancels the course and registrations.
   */
  async allotCourse(courseId: string): Promise<{ courseName: string; registrations: Registration[] }> {
    if (!courseId || !courseId.trim()) {
      throw new BadRequestError(ErrorMessages.COURSE_ID_REQUIRED);
    }

    const cleanCourseId = courseId.trim();

    // 1. Fetch course details
    const course = await this.courseRepo.getCourse(cleanCourseId);
    if (!course) {
      throw new NotFoundError(ErrorMessages.COURSE_NOT_FOUND(cleanCourseId));
    }

    if (course.status !== "PENDING") {
      throw new BadRequestError(ErrorMessages.COURSE_ALREADY_ALLOTTED(course.status));
    }

    // 2. Fetch all registrations for this course
    const allRegistrations = await this.registrationRepo.queryRegistrationsByCourse(cleanCourseId);
    
    // Filter active registrations (e.g. status ACCEPTED or CONFIRMED)
    // CANCELLED registrations are not counted towards the minimum limit
    const activeRegistrations = allRegistrations.filter(
      (reg) => reg.status === "ACCEPTED" || reg.status === "CONFIRMED"
    );

    const count = activeRegistrations.length;

    let targetStatus: any;

    if (count >= course.minEmployees) {
      targetStatus = StatusCodes.CONFIRMED;
    } else {
      targetStatus = StatusCodes.COURSE_CANCELED;
    }

    // 3. Update Course status
    await this.courseRepo.updateCourseStatus(cleanCourseId, targetStatus);

    // 4. Update status of registrations
    // If course is cancelled, update active registrations to COURSE_CANCELED.
    // If course is confirmed, update active registrations to CONFIRMED.
    const updatePromises = activeRegistrations.map((reg) =>
      this.registrationRepo.updateRegistrationStatus(cleanCourseId, reg.registrationId, targetStatus)
    );
    await Promise.all(updatePromises);

    // Update all active registrations local status for response
    activeRegistrations.forEach((reg) => {
      reg.status = targetStatus;
    });

    // 5. Sort by registrationId ascending and return
    const sortedRegs = activeRegistrations.sort((a, b) => a.registrationId.localeCompare(b.registrationId));
    return {
      courseName: course.courseName,
      registrations: sortedRegs,
    };
  }
}
