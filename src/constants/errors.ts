export const ErrorCodes = {
  INPUT_DATA_ERROR: "INPUT_DATA_ERROR",
  COURSE_FULL_ERROR: "COURSE_FULL_ERROR",
  ALREADY_CANCELLED: "ALREADY_CANCELLED",
  INTERNAL_SERVER_ERROR: "INTERNAL_SERVER_ERROR",
};

export const ErrorMessages = {
  // Course Validation
  COURSE_INSTRUCTOR_NAME_INVALID: "course_name and instructor_name must contain only alphabets and spaces.",
  DATE_FORMAT_INVALID: "start_date must be a valid date in DDMMYYYY format.",
  MIN_MAX_EMPLOYEES_INVALID: "min_employees and max_employees must be valid numbers.",
  MIN_EMPLOYEES_ZERO: "min_employees must be greater than 0.",
  MAX_LESS_THAN_MIN: "max_employees cannot be less than min_employees.",
  COURSE_CREATION_FAILED: "Failed to create course offering.",
  COURSE_ID_REQUIRED: "course_id is required.",
  COURSE_NOT_FOUND: (id: string) => `Course offering with ID "${id}" not found.`,
  COURSE_ALREADY_EXISTS: (id: string) => `Course offering with ID "${id}" already exists.`,
  COURSE_ALREADY_ALLOTTED: (status: string) => `Course is already in status "${status}" and cannot be allotted again.`,
  
  // Registration Validation
  EMAIL_COURSE_ID_MISSING: "valid email and course-offering-id missing",
  EMPLOYEE_NAME_INVALID: "employee_name is required and must contain only alphabets and spaces.",
  COURSE_ID_MISMATCH: "course_id in body does not match course_id in URL",
  COURSE_STATUS_INVALID_FOR_REG: (status: string) => `Cannot register. Course status is already "${status}".`,
  COURSE_FULL: "cannot register for course, course is full",
  EMPLOYEE_ALREADY_REGISTERED: "Employee is already registered for this course offering.",
  REGISTRATION_FAILED: "Failed to register employee.",
  REGISTRATION_ID_REQUIRED: "registration_id is required.",
  REGISTRATION_NOT_FOUND: (id: string) => `Registration with ID "${id}" not found.`,
  REGISTRATION_COURSE_NOT_FOUND: (courseId: string) => `Course offering with ID "${courseId}" associated with registration not found.`,
  CANCELLATION_PROCESSED: "Cancellation already processed",
  REGISTRATION_ALREADY_EXISTS: (id: string) => `Registration ID "${id}" already exists for this course.`,

  // System
  INTERNAL_SERVER_ERROR: "Internal Server Error",
};
