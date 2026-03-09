import { Router } from "express";
import { authService } from "../services/auth.service";
import { authMiddleware } from "../middleware/auth.middleware";
import { signupSchema, loginSchema } from "../validators";
import { ok, fail } from "../types";

const router = Router();

// POST /auth/signup — parents and mentors only
router.post("/signup", async (req, res) => {
  const parsed = signupSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json(fail("Validation error", parsed.error.flatten().fieldErrors));
    return;
  }

  try {
    const result = await authService.signup(parsed.data);
    res.status(201).json(ok(result));
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : "Signup failed";
    res.status(409).json(fail(message));
  }
});

// POST /auth/login
router.post("/login", async (req, res) => {
  const parsed = loginSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json(fail("Validation error", parsed.error.flatten().fieldErrors));
    return;
  }

  try {
    const result = await authService.login(parsed.data);
    res.json(ok(result));
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : "Login failed";
    res.status(401).json(fail(message));
  }
});

// GET /auth/me — protected
router.get("/me", authMiddleware, async (req, res) => {
  try {
    const user = await authService.me(req.user!.sub);
    res.json(ok(user));
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : "User not found";
    res.status(404).json(fail(message));
  }
});

export default router;
