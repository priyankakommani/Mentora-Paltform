import {
  pgTable,
  text,
  timestamp,
  pgEnum,
  uniqueIndex,
  serial,
  integer,
} from "drizzle-orm/pg-core";
import { relations } from "drizzle-orm";

// ─── Enums ───────────────────────────────────────────────────────────────────
export const roleEnum = pgEnum("role", ["PARENT", "MENTOR"]);

// ─── Users ───────────────────────────────────────────────────────────────────
export const users = pgTable("users", {
  id: serial("id").primaryKey(),
  email: text("email").notNull().unique(),
  password: text("password").notNull(),
  name: text("name").notNull(),
  role: roleEnum("role").notNull(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at")
    .defaultNow()
    .$onUpdateFn(() => new Date())
    .notNull(),
});

export const usersRelations = relations(users, ({ many }) => ({
  students: many(students),
  lessons: many(lessons),
}));

// ─── Students ────────────────────────────────────────────────────────────────
export const students = pgTable("students", {
  id: serial("id").primaryKey(),
  name: text("name").notNull(),
  email: text("email").unique(),
  parentId: integer("parent_id")
    .notNull()
    .references(() => users.id, { onDelete: "cascade" }),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at")
    .defaultNow()
    .$onUpdateFn(() => new Date())
    .notNull(),
});

export const studentsRelations = relations(students, ({ one, many }) => ({
  parent: one(users, { fields: [students.parentId], references: [users.id] }),
  bookings: many(bookings),
  sessionAttendees: many(sessionAttendees),
}));

// ─── Lessons ─────────────────────────────────────────────────────────────────
export const lessons = pgTable("lessons", {
  id: serial("id").primaryKey(),
  title: text("title").notNull(),
  description: text("description").notNull(),
  mentorId: integer("mentor_id")
    .notNull()
    .references(() => users.id, { onDelete: "cascade" }),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at")
    .defaultNow()
    .$onUpdateFn(() => new Date())
    .notNull(),
});

export const lessonsRelations = relations(lessons, ({ one, many }) => ({
  mentor: one(users, { fields: [lessons.mentorId], references: [users.id] }),
  bookings: many(bookings),
  sessions: many(sessions),
}));

// ─── Bookings ────────────────────────────────────────────────────────────────
export const bookings = pgTable(
  "bookings",
  {
    id: serial("id").primaryKey(),
    studentId: integer("student_id")
      .notNull()
      .references(() => students.id, { onDelete: "cascade" }),
    lessonId: integer("lesson_id")
      .notNull()
      .references(() => lessons.id, { onDelete: "cascade" }),
    createdAt: timestamp("created_at").defaultNow().notNull(),
  },
  (t) => [uniqueIndex("bookings_student_lesson_idx").on(t.studentId, t.lessonId)]
);

export const bookingsRelations = relations(bookings, ({ one }) => ({
  student: one(students, {
    fields: [bookings.studentId],
    references: [students.id],
  }),
  lesson: one(lessons, {
    fields: [bookings.lessonId],
    references: [lessons.id],
  }),
}));

// ─── Sessions ────────────────────────────────────────────────────────────────
export const sessions = pgTable("sessions", {
  id: serial("id").primaryKey(),
  lessonId: integer("lesson_id")
    .notNull()
    .references(() => lessons.id, { onDelete: "cascade" }),
  date: timestamp("date").notNull(),
  topic: text("topic").notNull(),
  summary: text("summary"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at")
    .defaultNow()
    .$onUpdateFn(() => new Date())
    .notNull(),
});

export const sessionsRelations = relations(sessions, ({ one, many }) => ({
  lesson: one(lessons, {
    fields: [sessions.lessonId],
    references: [lessons.id],
  }),
  attendees: many(sessionAttendees),
}));

// ─── Session Attendees ───────────────────────────────────────────────────────
export const sessionAttendees = pgTable(
  "session_attendees",
  {
    id: serial("id").primaryKey(),
    sessionId: integer("session_id")
      .notNull()
      .references(() => sessions.id, { onDelete: "cascade" }),
    studentId: integer("student_id")
      .notNull()
      .references(() => students.id, { onDelete: "cascade" }),
    joinedAt: timestamp("joined_at").defaultNow().notNull(),
  },
  (t) => [
    uniqueIndex("session_attendees_session_student_idx").on(
      t.sessionId,
      t.studentId
    ),
  ]
);

export const sessionAttendeesRelations = relations(
  sessionAttendees,
  ({ one }) => ({
    session: one(sessions, {
      fields: [sessionAttendees.sessionId],
      references: [sessions.id],
    }),
    student: one(students, {
      fields: [sessionAttendees.studentId],
      references: [students.id],
    }),
  })
);

// ─── Types ───────────────────────────────────────────────────────────────────
export type User = typeof users.$inferSelect;
export type NewUser = typeof users.$inferInsert;
export type Student = typeof students.$inferSelect;
export type NewStudent = typeof students.$inferInsert;
export type Lesson = typeof lessons.$inferSelect;
export type NewLesson = typeof lessons.$inferInsert;
export type Booking = typeof bookings.$inferSelect;
export type NewBooking = typeof bookings.$inferInsert;
export type Session = typeof sessions.$inferSelect;
export type NewSession = typeof sessions.$inferInsert;
export type SessionAttendee = typeof sessionAttendees.$inferSelect;
export type NewSessionAttendee = typeof sessionAttendees.$inferInsert;
