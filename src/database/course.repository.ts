import { GetCommand, PutCommand, UpdateCommand } from "@aws-sdk/lib-dynamodb";
import { docClient, TABLE_NAME } from "./dynamodb";
import { Course, getCoursePK, getCourseSK, CourseStatus } from "../models/course.model";
import { logger } from "../utils/logger";
import { ErrorMessages } from "../constants/errors";

export class CourseRepository {
  /**
   * Save a course to the database.
   * Uses condition expression to prevent overwriting an existing course offering.
   */
  async saveCourse(course: Course): Promise<void> {
    logger.info(`Saving course to DynamoDB: ${course.courseId}`);
    
    const params = {
      TableName: TABLE_NAME,
      Item: course,
      ConditionExpression: "attribute_not_exists(PK) AND attribute_not_exists(SK)",
    };

    try {
      await docClient.send(new PutCommand(params));
    } catch (error: any) {
      if (error.name === "ConditionalCheckFailedException") {
        throw new Error(ErrorMessages.COURSE_ALREADY_EXISTS(course.courseId));
      }
      logger.error(`Error saving course ${course.courseId}:`, error);
      throw error;
    }
  }

  /**
   * Fetch a course by its ID.
   */
  async getCourse(courseId: string): Promise<Course | null> {
    logger.info(`Fetching course: ${courseId}`);
    
    const params = {
      TableName: TABLE_NAME,
      Key: {
        PK: getCoursePK(courseId),
        SK: getCourseSK(courseId),
      },
    };

    try {
      const response = await docClient.send(new GetCommand(params));
      return (response.Item as Course) || null;
    } catch (error) {
      logger.error(`Error fetching course ${courseId}:`, error);
      throw error;
    }
  }

  /**
   * Update the status of a course.
   */
  async updateCourseStatus(courseId: string, status: CourseStatus): Promise<void> {
    logger.info(`Updating status of course ${courseId} to ${status}`);
    
    const params = {
      TableName: TABLE_NAME,
      Key: {
        PK: getCoursePK(courseId),
        SK: getCourseSK(courseId),
      },
      UpdateExpression: "SET #status = :status",
      ExpressionAttributeNames: {
        "#status": "status",
      },
      ExpressionAttributeValues: {
        ":status": status,
      },
    };

    try {
      await docClient.send(new UpdateCommand(params));
    } catch (error) {
      logger.error(`Error updating course status for ${courseId}:`, error);
      throw error;
    }
  }

  /**
   * Update the registered count of a course.
   */
  async updateCourseRegisteredCount(courseId: string, count: number): Promise<void> {
    logger.info(`Updating registeredCount of course ${courseId} to ${count}`);
    
    const params = {
      TableName: TABLE_NAME,
      Key: {
        PK: getCoursePK(courseId),
        SK: getCourseSK(courseId),
      },
      UpdateExpression: "SET registeredCount = :count",
      ExpressionAttributeValues: {
        ":count": count,
      },
    };

    try {
      await docClient.send(new UpdateCommand(params));
    } catch (error) {
      logger.error(`Error updating registeredCount for ${courseId}:`, error);
      throw error;
    }
  }
}
