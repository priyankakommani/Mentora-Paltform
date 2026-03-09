import { eq, and, inArray } from "drizzle-orm";
import { db } from "../db";
import { sessions, sessionAttendees, lessons, bookings, students } from "../db/schema";

export interface CreateSessionInput {
  lessonId: number;
  date: string; // ISO string
  topic: string;
  mentorId: number; // to verify ownership
}

export interface JoinSessionInput {
  sessionId: number;
  studentId: number;
  parentId: number; // verify ownership
}

export const sessionService = {
  async create(input: CreateSessionInput) {
    // Verify the lesson belongs to the requesting mentor
    const lesson = await db.query.lessons.findFirst({
      where: and(eq(lessons.id, input.lessonId), eq(lessons.mentorId, input.mentorId)),
    });
    if (!lesson) throw new Error("Lesson not found or you are not the mentor");

    const [session] = await db
      .insert(sessions)
      .values({
        lessonId: input.lessonId,
        date: new Date(input.date),
        topic: input.topic,
      })
      .returning();

    return session;
  },

  // Mentor: all sessions across all their lessons
  async listByMentor(mentorId: number) {
    const mentorLessons = await db.query.lessons.findMany({
      where: eq(lessons.mentorId, mentorId),
      columns: { id: true },
    });
    if (mentorLessons.length === 0) return [];
    const lessonIds = mentorLessons.map((l) => l.id);
    return db.query.sessions.findMany({
      where: inArray(sessions.lessonId, lessonIds),
      with: {
        lesson: true,
        attendees: { with: { student: true } },
      },
      orderBy: (s, { desc }) => desc(s.date),
    });
  },

  // Parent: sessions for lessons their students are booked into
  async listByParent(parentId: number) {
    const parentStudents = await db.query.students.findMany({
      where: eq(students.parentId, parentId),
      columns: { id: true },
    });
    if (parentStudents.length === 0) return [];
    const studentIds = parentStudents.map((s) => s.id);

    const parentBookings = await db.query.bookings.findMany({
      where: inArray(bookings.studentId, studentIds),
      columns: { lessonId: true },
    });
    if (parentBookings.length === 0) return [];
    const lessonIds = [...new Set(parentBookings.map((b) => b.lessonId))];

    return db.query.sessions.findMany({
      where: inArray(sessions.lessonId, lessonIds),
      with: {
        lesson: { with: { mentor: { columns: { password: false } } } },
        attendees: { with: { student: true } },
      },
      orderBy: (s, { desc }) => desc(s.date),
    });
  },

  async listByLesson(lessonId: number) {
    return db.query.sessions.findMany({
      where: eq(sessions.lessonId, lessonId),
      with: { attendees: { with: { student: true } } },
      orderBy: (s, { asc }) => asc(s.date),
    });
  },

  async joinSession(input: JoinSessionInput) {
    // Verify student belongs to parent
    const student = await db.query.students.findFirst({
      where: and(
        eq(students.id, input.studentId),
        eq(students.parentId, input.parentId)
      ),
    });
    if (!student) throw new Error("Student not found or does not belong to you");

    // Verify session exists
    const session = await db.query.sessions.findFirst({
      where: eq(sessions.id, input.sessionId),
    });
    if (!session) throw new Error("Session not found");

    // Verify student is booked for the lesson
    const booking = await db.query.bookings.findFirst({
      where: and(
        eq(bookings.studentId, input.studentId),
        eq(bookings.lessonId, session.lessonId)
      ),
    });
    if (!booking) {
      throw new Error("Student is not booked for this lesson");
    }

    // Prevent duplicate join
    const existing = await db.query.sessionAttendees.findFirst({
      where: and(
        eq(sessionAttendees.sessionId, input.sessionId),
        eq(sessionAttendees.studentId, input.studentId)
      ),
    });
    if (existing) throw new Error("Student has already joined this session");

    const [attendee] = await db
      .insert(sessionAttendees)
      .values({ sessionId: input.sessionId, studentId: input.studentId })
      .returning();

    return attendee;
  },
};
