import { z } from "zod";

// ─── Auth ─────────────────────────────────────────────────────────────────────
export const signupSchema = z.object({
  email: z.string().email("Invalid email address"),
  password: z
    .string()
    .min(8, "Password must be at least 8 characters")
    .regex(/[A-Z]/, "Password must contain at least one uppercase letter")
    .regex(/[0-9]/, "Password must contain at least one number"),
  name: z.string().min(2, "Name must be at least 2 characters").max(100),
  role: z.enum(["PARENT", "MENTOR"], {
    errorMap: () => ({ message: 'Role must be "PARENT" or "MENTOR"' }),
  }),
});

export const loginSchema = z.object({
  email: z.string().email("Invalid email address"),
  password: z.string().min(1, "Password is required"),
});

// ─── Student ──────────────────────────────────────────────────────────────────
export const createStudentSchema = z.object({
  name: z.string().min(2, "Name must be at least 2 characters").max(100),
  email: z.string().email("Invalid email").optional(),
});

// ─── Lesson ───────────────────────────────────────────────────────────────────
export const createLessonSchema = z.object({
  title: z.string().min(3, "Title must be at least 3 characters").max(200),
  description: z.string().min(10, "Description must be at least 10 characters").max(2000),
});

// ─── Booking ──────────────────────────────────────────────────────────────────
export const createBookingSchema = z.object({
  studentId: z.number().int().positive("studentId must be a positive integer"),
  lessonId: z.number().int().positive("lessonId must be a positive integer"),
});

// ─── Session ──────────────────────────────────────────────────────────────────
export const createSessionSchema = z.object({
  lessonId: z.number().int().positive("lessonId must be a positive integer"),
  date: z.string().datetime({ message: "date must be a valid ISO 8601 datetime" }),
  topic: z.string().min(3, "Topic must be at least 3 characters").max(300),
});

export const joinSessionSchema = z.object({
  studentId: z.number().int().positive("studentId must be a positive integer"),
});

// ─── LLM ─────────────────────────────────────────────────────────────────────
export const summarizeSchema = z.object({
  text: z.string(),
});
