import { Router } from "express";
import { authMiddleware, requireRole } from "../middleware/auth.middleware";
import { bookingService } from "../services/booking.service";
import { createBookingSchema } from "../validators";
import { ok, fail } from "../types";

const router = Router();

router.use(authMiddleware, requireRole("PARENT"));

// POST /bookings — parent assigns a student to a lesson
router.post("/", async (req, res) => {
  const parsed = createBookingSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json(fail("Validation error", parsed.error.flatten().fieldErrors));
    return;
  }

  try {
    const booking = await bookingService.create({
      ...parsed.data,
      parentId: req.user!.sub,
    });
    res.status(201).json(ok(booking));
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : "Failed to create booking";
    res.status(400).json(fail(message));
  }
});

// GET /bookings — list bookings for all students of the authenticated parent
router.get("/", async (req, res) => {
  const data = await bookingService.listByParent(req.user!.sub);
  res.json(ok(data));
});

export default router;
