import { eq, and } from "drizzle-orm";
import { db } from "../db";
import { bookings, students, lessons } from "../db/schema";

export interface CreateBookingInput {
  studentId: number;
  lessonId: number;
  parentId: number; // used to verify ownership
}

export const bookingService = {
  async create(input: CreateBookingInput) {
    // Verify the student belongs to the requesting parent
    const student = await db.query.students.findFirst({
      where: and(
        eq(students.id, input.studentId),
        eq(students.parentId, input.parentId)
      ),
    });
    if (!student) {
      throw new Error("Student not found or does not belong to you");
    }

    // Verify lesson exists
    const lesson = await db.query.lessons.findFirst({
      where: eq(lessons.id, input.lessonId),
    });
    if (!lesson) throw new Error("Lesson not found");

    // Check for duplicate booking
    const existing = await db.query.bookings.findFirst({
      where: and(
        eq(bookings.studentId, input.studentId),
        eq(bookings.lessonId, input.lessonId)
      ),
    });
    if (existing) throw new Error("Student is already booked for this lesson");

    const [booking] = await db
      .insert(bookings)
      .values({ studentId: input.studentId, lessonId: input.lessonId })
      .returning();

    return db.query.bookings.findFirst({
      where: eq(bookings.id, booking.id),
      with: { student: true, lesson: true },
    });
  },

  async listByParent(parentId: number) {
    const parentStudents = await db.query.students.findMany({
      where: eq(students.parentId, parentId),
      with: {
        bookings: { with: { lesson: { with: { mentor: { columns: { password: false } } } } } },
      },
    });
    return parentStudents;
  },
};
