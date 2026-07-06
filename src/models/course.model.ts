export type CourseStatus = "PENDING" | "CONFIRMED" | "COURSE_CANCELED";

export interface Course {
  PK: string; // COURSE#<courseId>
  SK: string; // COURSE#<courseId>
  courseId: string;
  courseName: string;
  instructorName: string;
  startDate: string;
  minEmployees: number;
  maxEmployees: number;
  status: CourseStatus;
  registeredCount: number;
  createdAt: string;
}

export interface CourseCreateInput {
  course_name: string;
  instructor_name: string;
  start_date: string;
  min_employees: number;
  max_employees: number;
}

export function generateCourseId(courseName: string, instructorName: string): string {
  const cleanName = courseName.trim().replace(/\s+/g, ' ');
  const cleanInstructor = instructorName.trim().replace(/\s+/g, ' ');
  return `OFFERING-${cleanName}-${cleanInstructor}`;
}

export function getCoursePK(courseId: string): string {
  return `COURSE#${courseId}`;
}

export function getCourseSK(courseId: string): string {
  return `COURSE#${courseId}`;
}
