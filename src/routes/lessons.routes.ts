import { Router } from "express";
import { authMiddleware, requireRole } from "../middleware/auth.middleware";
import { lessonService } from "../services/lesson.service";
import { sessionService } from "../services/session.service";
import { createLessonSchema } from "../validators";
import { ok, fail } from "../types";

const router = Router();

router.use(authMiddleware);

// POST /lessons — mentor only
router.post("/", requireRole("MENTOR"), async (req, res) => {
  const parsed = createLessonSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json(fail("Validation error", parsed.error.flatten().fieldErrors));
    return;
  }

  try {
    const lesson = await lessonService.create({
      ...parsed.data,
      mentorId: req.user!.sub,
    });
    res.status(201).json(ok(lesson));
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : "Failed to create lesson";
    res.status(400).json(fail(message));
  }
});

// GET /lessons — any authenticated user can browse lessons
router.get("/", async (_req, res) => {
  const lessons = await lessonService.list();
  res.json(ok(lessons));
});

// GET /lessons/:id/sessions — any authenticated user
router.get("/:id/sessions", async (req, res) => {
  const sessions = await sessionService.listByLesson(Number(req.params.id));
  res.json(ok(sessions));
});

// GET /lessons/:id
router.get("/:id", async (req, res) => {
  const lesson = await lessonService.findById(Number(req.params.id));
  if (!lesson) {
    res.status(404).json(fail("Lesson not found"));
    return;
  }
  res.json(ok(lesson));
});

export default router;
