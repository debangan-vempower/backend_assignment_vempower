export class AppError extends Error {
  public readonly statusCode: number;
  public readonly errorCode?: string;
  public readonly details?: any;

  constructor(message: string, statusCode: number, errorCode?: string, details?: any) {
    super(message);
    this.statusCode = statusCode;
    this.errorCode = errorCode;
    this.details = details;
    Object.setPrototypeOf(this, new.target.prototype);
  }
}

export class BadRequestError extends AppError {
  constructor(message: string, errorCode?: string, details?: any) {
    super(message, 400, errorCode, details);
  }
}

export class NotFoundError extends AppError {
  constructor(message: string, errorCode?: string, details?: any) {
    super(message, 404, errorCode, details);
  }
}

export class ConflictError extends AppError {
  constructor(message: string, errorCode?: string, details?: any) {
    super(message, 409, errorCode, details);
  }
}
