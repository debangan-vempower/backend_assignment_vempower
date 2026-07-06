import {
  CreateTableCommand,
  DescribeTableCommand,
  ResourceNotFoundException,
} from "@aws-sdk/client-dynamodb";
import { dynamoClient, TABLE_NAME } from "./dynamodb";
import { logger } from "../utils/logger";
import { startLocalDb } from "./local-db-server";
import dotenv from "dotenv";

dotenv.config();

export async function setupDatabase() {
  const endpoint = process.env.DYNAMODB_ENDPOINT;
  if (endpoint && (endpoint.includes("localhost") || endpoint.includes("127.0.0.1"))) {
    try {
      const url = new URL(endpoint);
      const port = url.port ? parseInt(url.port, 10) : 8000;
      await startLocalDb(port);
    } catch (e) {
      logger.warn(`Failed to parse endpoint URL: ${endpoint}. Attempting port 8000 directly.`);
      await startLocalDb(8000);
    }
  }

  logger.info(`Checking if DynamoDB table "${TABLE_NAME}" exists...`);

  try {
    const describeResult = await dynamoClient.send(
      new DescribeTableCommand({ TableName: TABLE_NAME })
    );
    logger.info(`Table "${TABLE_NAME}" already exists. Status: ${describeResult.Table?.TableStatus}`);
    return;
  } catch (error) {
    if (error instanceof ResourceNotFoundException) {
      logger.info(`Table "${TABLE_NAME}" does not exist. Creating table...`);
    } else {
      logger.error("Failed to describe table. Is DynamoDB running/reachable?", error);
      throw error;
    }
  }

  try {
    const createTableCommand = new CreateTableCommand({
      TableName: TABLE_NAME,
      AttributeDefinitions: [
        { AttributeName: "PK", AttributeType: "S" },
        { AttributeName: "SK", AttributeType: "S" },
      ],
      KeySchema: [
        { AttributeName: "PK", KeyType: "HASH" },
        { AttributeName: "SK", KeyType: "RANGE" },
      ],
      BillingMode: "PAY_PER_REQUEST",
      GlobalSecondaryIndexes: [
        {
          IndexName: "GSI1",
          KeySchema: [
            { AttributeName: "SK", KeyType: "HASH" },
            { AttributeName: "PK", KeyType: "RANGE" },
          ],
          Projection: {
            ProjectionType: "ALL",
          },
        },
      ],
    });

    const result = await dynamoClient.send(createTableCommand);
    logger.info(`Table "${TABLE_NAME}" created successfully. Status: ${result.TableDescription?.TableStatus}`);
  } catch (error) {
    logger.error("Error creating DynamoDB table:", error);
    throw error;
  }
}

// Run the script directly if invoked
if (require.main === module) {
  setupDatabase()
    .then(() => {
      logger.info("Database setup finished.");
      process.exit(0);
    })
    .catch((err) => {
      logger.error("Database setup failed:", err);
      process.exit(1);
    });
}
