import "dotenv/config";
import express from "express";
import cors from "cors";
import morgan from "morgan";

import { config } from "./config";
import { fail } from "./types";

import authRoutes from "./routes/auth.routes";
import studentsRoutes from "./routes/students.routes";
import lessonsRoutes from "./routes/lessons.routes";
import bookingsRoutes from "./routes/bookings.routes";
import sessionsRoutes from "./routes/sessions.routes";
import llmRoutes from "./routes/llm.routes";

const app = express();

// ─── Global Middleware ────────────────────────────────────────────────────────
app.use(morgan("dev"));
app.use(cors());
app.use(express.json());

// ─── Health Check ─────────────────────────────────────────────────────────────
app.get("/health", (_req, res) => {
  res.json({ status: "ok", env: config.nodeEnv, timestamp: new Date().toISOString() });
});

// ─── Routes ───────────────────────────────────────────────────────────────────
app.use("/auth", authRoutes);
app.use("/students", studentsRoutes);
app.use("/lessons", lessonsRoutes);
app.use("/bookings", bookingsRoutes);
app.use("/sessions", sessionsRoutes);
app.use("/llm", llmRoutes);

// ─── 404 Handler ─────────────────────────────────────────────────────────────
app.use((req, res) => {
  res.status(404).json(fail(`Route not found: ${req.method} ${req.path}`));
});

// ─── Global Error Handler ─────────────────────────────────────────────────────
app.use((err: Error, _req: express.Request, res: express.Response, _next: express.NextFunction) => {
  console.error("[Unhandled Error]", err);
  res.status(500).json(fail("Internal server error"));
});

// ─── Start Server ─────────────────────────────────────────────────────────────
app.listen(config.port, () => {
  console.log(`\n Mentora Backend running on http://localhost:${config.port}`);
  console.log(` Environment : ${config.nodeEnv}`);
  console.log(` LLM Model   : ${config.llmModel}\n`);
});

export default app;
