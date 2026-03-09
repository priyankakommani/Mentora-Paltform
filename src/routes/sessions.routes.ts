import { Router } from "express";
import { authMiddleware, requireRole } from "../middleware/auth.middleware";
import { sessionService } from "../services/session.service";
import { createSessionSchema, joinSessionSchema } from "../validators";
import { ok, fail } from "../types";

const router = Router();

router.use(authMiddleware);

// GET /sessions — role-aware list
// MENTOR: all sessions for their lessons
// PARENT: sessions for lessons their students are booked into
router.get("/", async (req, res) => {
  try {
    const sessions =
      req.user!.role === "MENTOR"
        ? await sessionService.listByMentor(req.user!.sub)
        : await sessionService.listByParent(req.user!.sub);
    res.json(ok(sessions));
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : "Failed to fetch sessions";
    res.status(500).json(fail(message));
  }
});

// POST /sessions — mentor only
// Creates a session (topic is a short title; summary is set later via POST /llm/summarize/:sessionId)
router.post("/", requireRole("MENTOR"), async (req, res) => {
  const parsed = createSessionSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json(fail("Validation error", parsed.error.flatten().fieldErrors));
    return;
  }

  try {
    const session = await sessionService.create({
      ...parsed.data,
      mentorId: req.user!.sub,
    });
    res.status(201).json(ok(session));
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : "Failed to create session";
    res.status(400).json(fail(message));
  }
});

// POST /sessions/:id/attendees — parent enrolls a student into a session
router.post("/:id/attendees", requireRole("PARENT"), async (req, res) => {
  const parsed = joinSessionSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json(fail("Validation error", parsed.error.flatten().fieldErrors));
    return;
  }

  try {
    const attendee = await sessionService.joinSession({
      sessionId: Number(req.params.id),
      studentId: parsed.data.studentId,
      parentId: req.user!.sub,
    });
    res.status(201).json(ok(attendee));
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : "Failed to join session";
    res.status(400).json(fail(message));
  }
});

export default router;
