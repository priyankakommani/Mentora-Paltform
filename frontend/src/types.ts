// ─── Auth ─────────────────────────────────────────────────────────────────────
export interface User {
  id: number;
  email: string;
  name: string;
  role: "PARENT" | "MENTOR";
  createdAt: string;
  updatedAt: string;
}

// ─── Students ────────────────────────────────────────────────────────────────
export interface Student {
  id: number;
  name: string;
  email: string | null;
  parentId: number;
  createdAt: string;
  updatedAt: string;
}

// ─── Lessons ─────────────────────────────────────────────────────────────────
export interface Lesson {
  id: number;
  title: string;
  description: string;
  mentorId: number;
  createdAt: string;
  updatedAt: string;
}

// ─── Bookings ────────────────────────────────────────────────────────────────
export interface Booking {
  id: number;
  studentId: number;
  lessonId: number;
  createdAt: string;
}

export interface BookingWithDetails extends Booking {
  student: Student;
  lesson: Lesson;
}

// ─── Sessions ────────────────────────────────────────────────────────────────
export interface SessionAttendee {
  id: number;
  sessionId: number;
  studentId: number;
  student?: Student;
  joinedAt: string;
}

export interface Session {
  id: number;
  lessonId: number;
  lesson?: Lesson;
  date: string;
  topic: string;
  summary: string | null;
  attendees?: SessionAttendee[];
  createdAt: string;
  updatedAt: string;
}

// ─── API Response ─────────────────────────────────────────────────────────────
export interface ApiSuccess<T> {
  success: true;
  data: T;
}

export interface ApiError {
  success: false;
  error: string;
  details?: unknown;
}

export type ApiResponse<T> = ApiSuccess<T> | ApiError;
