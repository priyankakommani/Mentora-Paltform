import type {
  ApiResponse,
  User,
  Student,
  Lesson,
  Booking,
  Session,
} from "../types";

const BASE = "";

function getToken(): string | null {
  return localStorage.getItem("token");
}

function authHeaders(): HeadersInit {
  const token = getToken();
  return token ? { Authorization: `Bearer ${token}` } : {};
}

async function request<T>(
  path: string,
  options: RequestInit = {}
): Promise<T> {
  const res = await fetch(`${BASE}${path}`, {
    headers: {
      "Content-Type": "application/json",
      ...authHeaders(),
      ...(options.headers ?? {}),
    },
    ...options,
  });
  const json: ApiResponse<T> = await res.json();
  if (!json.success) {
    throw new Error((json as { error: string }).error);
  }
  return (json as { success: true; data: T }).data;
}

// ─── Auth ─────────────────────────────────────────────────────────────────────
export const authApi = {
  signup: (body: { email: string; password: string; name: string; role: "PARENT" | "MENTOR" }) =>
    request<{ user: User; token: string }>("/auth/signup", {
      method: "POST",
      body: JSON.stringify(body),
    }),

  login: (body: { email: string; password: string }) =>
    request<{ user: User; token: string }>("/auth/login", {
      method: "POST",
      body: JSON.stringify(body),
    }),

  me: () => request<User>("/auth/me"),
};

// ─── Students ────────────────────────────────────────────────────────────────
export const studentsApi = {
  list: () => request<Student[]>("/students"),

  create: (body: { name: string; email?: string }) =>
    request<Student>("/students", {
      method: "POST",
      body: JSON.stringify(body),
    }),

  update: (id: number, body: { name?: string; email?: string }) =>
    request<Student>(`/students/${id}`, {
      method: "PATCH",
      body: JSON.stringify(body),
    }),

  remove: (id: number) =>
    request<{ message: string }>(`/students/${id}`, { method: "DELETE" }),
};

// ─── Lessons ─────────────────────────────────────────────────────────────────
export const lessonsApi = {
  list: () => request<Lesson[]>("/lessons"),

  create: (body: { title: string; description: string }) =>
    request<Lesson>("/lessons", {
      method: "POST",
      body: JSON.stringify(body),
    }),

  update: (id: number, body: { title?: string; description?: string }) =>
    request<Lesson>(`/lessons/${id}`, {
      method: "PATCH",
      body: JSON.stringify(body),
    }),

  remove: (id: number) =>
    request<{ message: string }>(`/lessons/${id}`, { method: "DELETE" }),

  sessions: (id: number) => request<Session[]>(`/lessons/${id}/sessions`),
};

// ─── Bookings ────────────────────────────────────────────────────────────────
export const bookingsApi = {
  list: async () => {
    const students = await request<any[]>("/bookings");
    return students.flatMap(s => s.bookings);
  },

  create: (body: { studentId: number; lessonId: number }) =>
    request<Booking>("/bookings", {
      method: "POST",
      body: JSON.stringify(body),
    }),

  remove: (id: number) =>
    request<{ message: string }>(`/bookings/${id}`, { method: "DELETE" }),
};

// ─── Sessions ────────────────────────────────────────────────────────────────
export const sessionsApi = {
  list: () => request<Session[]>("/sessions"),

  create: (body: { lessonId: number; date: string; topic: string }) =>
    request<Session>("/sessions", {
      method: "POST",
      body: JSON.stringify(body),
    }),

  addAttendee: (sessionId: number, studentId: number) =>
    request<{ message: string }>(`/sessions/${sessionId}/attendees`, {
      method: "POST",
      body: JSON.stringify({ studentId }),
    }),

  summarize: (sessionId: number) =>
    request<{ summary: string }>(`/llm/summarize/${sessionId}`, {
      method: "POST",
    }),
};
