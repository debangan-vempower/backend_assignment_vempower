import { GetCommand, PutCommand, QueryCommand, UpdateCommand, DeleteCommand } from "@aws-sdk/lib-dynamodb";
import { docClient, TABLE_NAME } from "./dynamodb";
import { Registration, getRegistrationSK } from "../models/registration.model";
import { getCoursePK } from "../models/course.model";
import { logger } from "../utils/logger";
import { ErrorMessages } from "../constants/errors";

export class RegistrationRepository {
  /**
   * Save a registration item.
   * ConditionExpression ensures that the registration_id (Sort Key) is unique for this course (Partition Key).
   */
  async saveRegistration(registration: Registration): Promise<void> {
    logger.info(`Saving registration: ${registration.registrationId}`);
    
    const params = {
      TableName: TABLE_NAME,
      Item: registration,
      ConditionExpression: "attribute_not_exists(PK) AND attribute_not_exists(SK)",
    };

    try {
      await docClient.send(new PutCommand(params));
    } catch (error: any) {
      if (error.name === "ConditionalCheckFailedException") {
        throw new Error(ErrorMessages.REGISTRATION_ALREADY_EXISTS(registration.registrationId));
      }
      logger.error(`Error saving registration ${registration.registrationId}:`, error);
      throw error;
    }
  }

  /**
   * Fetch all registrations for a course.
   */
  async queryRegistrationsByCourse(courseId: string): Promise<Registration[]> {
    logger.info(`Querying registrations for course: ${courseId}`);
    
    const params = {
      TableName: TABLE_NAME,
      KeyConditionExpression: "PK = :pk AND begins_with(SK, :skPrefix)",
      ExpressionAttributeValues: {
        ":pk": getCoursePK(courseId),
        ":skPrefix": "REGISTRATION#",
      },
    };

    try {
      const response = await docClient.send(new QueryCommand(params));
      return (response.Items as Registration[]) || [];
    } catch (error) {
      logger.error(`Error querying registrations for course ${courseId}:`, error);
      throw error;
    }
  }

  /**
   * Fetch a registration by registrationId alone using GSI1.
   */
  async queryRegistrationByIdOnly(registrationId: string): Promise<Registration | null> {
    logger.info(`Querying GSI1 for registrationId: ${registrationId}`);
    
    const params = {
      TableName: TABLE_NAME,
      IndexName: "GSI1",
      KeyConditionExpression: "SK = :sk",
      ExpressionAttributeValues: {
        ":sk": getRegistrationSK(registrationId),
      },
    };

    try {
      const response = await docClient.send(new QueryCommand(params));
      if (response.Items && response.Items.length > 0) {
        return response.Items[0] as Registration;
      }
      return null;
    } catch (error) {
      logger.error(`Error querying GSI1 for registrationId ${registrationId}:`, error);
      throw error;
    }
  }

  /**
   * Update the status of a registration.
   */
  async updateRegistrationStatus(
    courseId: string,
    registrationId: string,
    status: string
  ): Promise<void> {
    logger.info(`Updating registration ${registrationId} status to ${status}`);
    
    const params = {
      TableName: TABLE_NAME,
      Key: {
        PK: getCoursePK(courseId),
        SK: getRegistrationSK(registrationId),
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
      logger.error(`Error updating registration ${registrationId} status:`, error);
      throw error;
    }
  }

  /**
   * Delete a registration (used for cancellation before allotment, or we can use update status).
   */
  async deleteRegistration(courseId: string, registrationId: string): Promise<void> {
    logger.info(`Deleting registration ${registrationId} from course ${courseId}`);
    
    const params = {
      TableName: TABLE_NAME,
      Key: {
        PK: getCoursePK(courseId),
        SK: getRegistrationSK(registrationId),
      },
    };

    try {
      await docClient.send(new DeleteCommand(params));
    } catch (error) {
      logger.error(`Error deleting registration ${registrationId}:`, error);
      throw error;
    }
  }
}
