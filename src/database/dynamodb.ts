import { DynamoDBClient } from "@aws-sdk/client-dynamodb";
import { DynamoDBDocumentClient } from "@aws-sdk/lib-dynamodb";
import dotenv from "dotenv";
import { logger } from "../utils/logger";

dotenv.config();

const region = process.env.AWS_REGION || "us-east-1";
const endpoint = process.env.DYNAMODB_ENDPOINT;
const accessKeyId = process.env.AWS_ACCESS_KEY_ID;
const secretAccessKey = process.env.AWS_SECRET_ACCESS_KEY;

logger.info(`Initializing DynamoDB client. Region: ${region}, Endpoint: ${endpoint || "default AWS"}`);

const clientConfig: any = {
  region,
};

if (endpoint) {
  clientConfig.endpoint = endpoint;
}

if (accessKeyId && secretAccessKey) {
  clientConfig.credentials = {
    accessKeyId,
    secretAccessKey,
  };
}

export const dynamoClient = new DynamoDBClient(clientConfig);

// Configure the Document Client for simpler data mapping
export const docClient = DynamoDBDocumentClient.from(dynamoClient, {
  marshallOptions: {
    convertEmptyValues: true,
    removeUndefinedValues: true,
    convertClassInstanceToMap: true,
  },
  unmarshallOptions: {
    wrapNumbers: false,
  },
});

export const TABLE_NAME = "CourseManagement";
