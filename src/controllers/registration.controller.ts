import { Request, Response, NextFunction } from "express";
import { RegistrationService } from "../services/registration.service";
import { logger } from "../utils/logger";
import { Messages } from "../constants/messages";
import { StatusCodes } from "../constants/status";

const registrationService = new RegistrationService();

export async function registerEmployee(req: Request, res: Response, next: NextFunction) {
  try {
    const { course_id } = req.params;
    logger.info(`POST /add/register/${course_id} called with body:`, req.body);
    
    const result = await registrationService.registerEmployee(course_id, req.body);
    
    res.status(200).json({
      status: 200,
      message: Messages.REGISTRATION_SUCCESS(result.courseId),
      data: {
        success: {
          registration_id: result.registrationId,
          status: result.status,
        },
      },
    });
  } catch (error) {
    next(error);
  }
}

export async function cancelRegistration(req: Request, res: Response, next: NextFunction) {
  try {
    const { registration_id } = req.params;
    logger.info(`POST /cancel/${registration_id} called`);
    
    const result = await registrationService.cancelRegistration(registration_id);
    
    const message = result.status === StatusCodes.CANCEL_ACCEPTED
      ? Messages.CANCEL_SUCCESS(result.courseName)
      : Messages.CANCEL_FAILED;

    res.status(200).json({
      status: 200,
      message,
      data: {
        success: {
          registration_id: result.registration_id,
          course_id: result.course_id,
          status: result.status,
        },
      },
    });
  } catch (error) {
    next(error);
  }
}
