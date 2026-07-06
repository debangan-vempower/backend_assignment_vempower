export const Messages = {
  COURSE_ADDED_SUCCESS: "course added successfully",
  REGISTRATION_SUCCESS: (courseId: string) => `successfully registered for ${courseId}`,
  CANCEL_SUCCESS: (courseName: string) => `successfully cancelled registration for ${courseName}`,
  CANCEL_FAILED: "Cancel registration unsuccessfull",
  ALLOT_SUCCESS: "successfully allotted course to registered employees",
};
