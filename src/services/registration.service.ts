import { RegistrationRepository } from "../database/registration.repository";
import { CourseRepository } from "../database/course.repository";
import { Registration, RegistrationCreateInput, generateRegistrationId, getRegistrationSK } from "../models/registration.model";
import { getCoursePK } from "../models/course.model";
import { BadRequestError, NotFoundError } from "../utils/errors";
import { logger } from "../utils/logger";
import { isValidName, isValidEmail } from "../utils/validators";
import { ErrorCodes, ErrorMessages } from "../constants/errors";
import { StatusCodes } from "../constants/status";

export class RegistrationService {
  private registrationRepo = new RegistrationRepository();
  private courseRepo = new CourseRepository();

  /**
   * Register an employee for a course.
   */
  async registerEmployee(courseId: string, input: RegistrationCreateInput): Promise<Registration> {
    const { employee_name, email, course_id } = input;

    // Validation
    if (!isValidEmail(email) || !course_id || !course_id.trim() || !courseId || !courseId.trim()) {
      throw new BadRequestError(
        ErrorCodes.INPUT_DATA_ERROR,
        ErrorCodes.INPUT_DATA_ERROR,
        { failure: { Message: ErrorMessages.EMAIL_COURSE_ID_MISSING } }
      );
    }

    if (!isValidName(employee_name)) {
      throw new BadRequestError(
        ErrorCodes.INPUT_DATA_ERROR,
        ErrorCodes.INPUT_DATA_ERROR,
        { failure: { Message: ErrorMessages.EMPLOYEE_NAME_INVALID } }
      );
    }

    const cleanCourseId = courseId.trim();
    const cleanBodyCourseId = course_id.trim();
    const cleanEmail = email.trim().toLowerCase();
    const cleanName = employee_name.trim().replace(/\s+/g, ' ');

    if (cleanCourseId !== cleanBodyCourseId) {
      throw new BadRequestError(
        ErrorCodes.INPUT_DATA_ERROR,
        ErrorCodes.INPUT_DATA_ERROR,
        { failure: { Message: ErrorMessages.COURSE_ID_MISMATCH } }
      );
    }

    // 1. Fetch the course
    const course = await this.courseRepo.getCourse(cleanCourseId);
    if (!course) {
      throw new NotFoundError(ErrorMessages.COURSE_NOT_FOUND(cleanCourseId));
    }

    // If course is cancelled or confirmed, registrations cannot be added
    if (course.status !== StatusCodes.PENDING) {
      throw new BadRequestError(ErrorMessages.COURSE_STATUS_INVALID_FOR_REG(course.status));
    }

    // 2. Fetch all registrations for this course to check constraints
    const allRegistrations = await this.registrationRepo.queryRegistrationsByCourse(cleanCourseId);

    // Filter active registrations (accepted or confirmed)
    const activeRegistrations = allRegistrations.filter(
      (r) => r.status === StatusCodes.ACCEPTED || r.status === StatusCodes.CONFIRMED
    );

    // Check if seats are available
    if (activeRegistrations.length >= course.maxEmployees) {
      logger.warn(`Course ${cleanCourseId} is full. Max employees: ${course.maxEmployees}`);
      throw new BadRequestError(
        ErrorCodes.COURSE_FULL_ERROR,
        ErrorCodes.COURSE_FULL_ERROR,
        { failure: { Message: ErrorMessages.COURSE_FULL } }
      );
    }

    const registrationId = generateRegistrationId(cleanName, cleanCourseId);

    // Check unique employee_name + email + course_id combination
    // and unique registrationId (employee_name + course_id)
    const duplicateReg = allRegistrations.find(
      (r) => r.registrationId === registrationId || r.email.toLowerCase() === cleanEmail
    );

    if (duplicateReg) {
      if (duplicateReg.status !== StatusCodes.CANCELLED) {
        throw new BadRequestError(ErrorMessages.EMPLOYEE_ALREADY_REGISTERED);
      } else {
        // If the duplicate registration was cancelled, we delete the cancelled one first
        // so that we can insert the new active one without key conflict.
        logger.info(`Found previously cancelled registration for ${registrationId}. Deleting before recreation.`);
        await this.registrationRepo.deleteRegistration(cleanCourseId, registrationId);
      }
    }

    const registration: Registration = {
      PK: getCoursePK(cleanCourseId),
      SK: getRegistrationSK(registrationId),
      registrationId,
      courseId: cleanCourseId,
      employeeName: cleanName,
      email: cleanEmail,
      status: StatusCodes.ACCEPTED as any,
      createdAt: new Date().toISOString(),
    };

    try {
      await this.registrationRepo.saveRegistration(registration);

      // Update registered count on the course details item
      const newCount = activeRegistrations.length + 1;
      await this.courseRepo.updateCourseRegisteredCount(cleanCourseId, newCount);

      return registration;
    } catch (error: any) {
      throw new BadRequestError(error.message || ErrorMessages.REGISTRATION_FAILED);
    }
  }

  /**
   * Cancel a registration.
   */
  async cancelRegistration(registrationId: string): Promise<{ registration_id: string; course_id: string; courseName: string; status: "CANCEL_ACCEPTED" | "CANCEL_REJECTED" }> {
    if (!registrationId || !registrationId.trim()) {
      throw new BadRequestError(ErrorMessages.REGISTRATION_ID_REQUIRED);
    }

    const cleanRegId = registrationId.trim();

    // 1. Query GSI1 to find the registration
    const registration = await this.registrationRepo.queryRegistrationByIdOnly(cleanRegId);
    if (!registration) {
      throw new NotFoundError(ErrorMessages.REGISTRATION_NOT_FOUND(cleanRegId));
    }

    // Fetch the associated course details
    const course = await this.courseRepo.getCourse(registration.courseId);
    if (!course) {
      throw new NotFoundError(ErrorMessages.REGISTRATION_COURSE_NOT_FOUND(registration.courseId));
    }

    // If already cancelled
    if (registration.status === StatusCodes.CANCELLED) {
      throw new BadRequestError(
        ErrorCodes.ALREADY_CANCELLED,
        ErrorCodes.ALREADY_CANCELLED,
        { failure: { Message: ErrorMessages.CANCELLATION_PROCESSED } }
      );
    }

    // 3. Apply cancellation rules
    // Before allotment (course status is PENDING)
    if (course.status === StatusCodes.PENDING) {
      // Mark registration as CANCELLED
      await this.registrationRepo.updateRegistrationStatus(
        registration.courseId,
        cleanRegId,
        StatusCodes.CANCELLED
      );

      const allRegs = await this.registrationRepo.queryRegistrationsByCourse(registration.courseId);
      const activeCount = allRegs.filter(
        (r) => (r.status === StatusCodes.ACCEPTED || r.status === StatusCodes.CONFIRMED) && r.registrationId !== cleanRegId
      ).length;

      await this.courseRepo.updateCourseRegisteredCount(registration.courseId, activeCount);

      return {
        registration_id: cleanRegId,
        course_id: registration.courseId,
        courseName: course.courseName,
        status: StatusCodes.CANCEL_ACCEPTED as any,
      };
    }

    // After allotment (course status is CONFIRMED or COURSE_CANCELED)
    logger.warn(`Attempted to cancel registration ${cleanRegId} after course allotment. Status is ${course.status}.`);
    return {
      registration_id: cleanRegId,
      course_id: registration.courseId,
      courseName: course.courseName,
      status: StatusCodes.CANCEL_REJECTED as any,
    };
  }
}
