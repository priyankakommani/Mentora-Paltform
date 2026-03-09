import { Router } from "express";
import { authMiddleware, requireRole } from "../middleware/auth.middleware";
import { studentService } from "../services/student.service";
import { createStudentSchema } from "../validators";
import { ok, fail } from "../types";

const router = Router();

// All /students routes require authentication + PARENT role
router.use(authMiddleware, requireRole("PARENT"));

// POST /students — create a student under the authenticated parent
router.post("/", async (req, res) => {
  const parsed = createStudentSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json(fail("Validation error", parsed.error.flatten().fieldErrors));
    return;
  }

  try {
    const student = await studentService.create({
      ...parsed.data,
      parentId: req.user!.sub,
    });
    res.status(201).json(ok(student));
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : "Failed to create student";
    res.status(400).json(fail(message));
  }
});

// GET /students — list all students belonging to the authenticated parent
router.get("/", async (req, res) => {
  const students = await studentService.listByParent(req.user!.sub);
  res.json(ok(students));
});

export default router;
