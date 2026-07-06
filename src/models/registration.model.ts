export type RegistrationStatus = "ACCEPTED" | "CONFIRMED" | "CANCELLED" | "COURSE_CANCELED";

export interface Registration {
  PK: string; // COURSE#<courseId>
  SK: string; // REGISTRATION#<registrationId>
  registrationId: string;
  courseId: string;
  employeeName: string;
  email: string;
  status: RegistrationStatus;
  createdAt: string;
}

export interface RegistrationCreateInput {
  employee_name: string;
  email: string;
  course_id: string;
}

export function generateRegistrationId(employeeName: string, courseId: string): string {
  const cleanEmployee = employeeName.trim().replace(/\s+/g, ' ');
  return `${cleanEmployee}-${courseId.trim()}`;
}

export function getRegistrationSK(registrationId: string): string {
  return `REGISTRATION#${registrationId}`;
}
