import { eq } from "drizzle-orm";
import { db } from "../db";
import { students } from "../db/schema";

export interface CreateStudentInput {
  name: string;
  email?: string;
  parentId: number;
}

export const studentService = {
  async create(input: CreateStudentInput) {
    const [student] = await db.insert(students).values(input).returning();
    return student;
  },

  async listByParent(parentId: number) {
    return db.query.students.findMany({
      where: eq(students.parentId, parentId),
      with: {
        bookings: {
          with: { lesson: true },
        },
      },
    });
  },

  async findById(id: number) {
    return db.query.students.findFirst({
      where: eq(students.id, id),
      with: { parent: { columns: { password: false } } },
    });
  },
};
