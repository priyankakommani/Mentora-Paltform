import { eq } from "drizzle-orm";
import { db } from "../db";
import { lessons } from "../db/schema";

export interface CreateLessonInput {
  title: string;
  description: string;
  mentorId: number;
}

export const lessonService = {
  async create(input: CreateLessonInput) {
    const [lesson] = await db.insert(lessons).values(input).returning();
    return lesson;
  },

  async list() {
    return db.query.lessons.findMany({
      with: { mentor: { columns: { password: false } } },
    });
  },

  async findById(id: number) {
    return db.query.lessons.findFirst({
      where: eq(lessons.id, id),
      with: {
        mentor: { columns: { password: false } },
        sessions: true,
        bookings: { with: { student: true } },
      },
    });
  },

  async listByMentor(mentorId: number) {
    return db.query.lessons.findMany({
      where: eq(lessons.mentorId, mentorId),
      with: { sessions: true },
    });
  },
};
