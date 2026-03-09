import { Router } from "express";
import { eq } from "drizzle-orm";
import { authMiddleware } from "../middleware/auth.middleware";
import { rateLimiter } from "../middleware/rateLimiter.middleware";
import { llmService, LLM_MIN_LENGTH, LLM_MAX_LENGTH } from "../services/llm.service";
import { summarizeSchema } from "../validators";
import { ok, fail } from "../types";
import { config } from "../config";
import { db } from "../db";
import { sessions } from "../db/schema";

const router = Router();

const llmRateLimit = rateLimiter({
  windowMs: config.llmRateLimitWindowMs,
  max: config.llmRateLimitMax,
});

// POST /llm/summarize/:sessionId — mentor provides session notes in body; LLM generates summary and saves it
router.post("/summarize/:sessionId", authMiddleware, llmRateLimit, async (req, res) => {
  const sessionId = Number(req.params.sessionId);
  if (!Number.isInteger(sessionId) || sessionId <= 0) {
    res.status(400).json(fail("Invalid session ID"));
    return;
  }

  const session = await db.query.sessions.findFirst({
    where: eq(sessions.id, sessionId),
  });
  if (!session) {
    res.status(404).json(fail("Session not found"));
    return;
  }

  // Notes come from the request body — these are what happened in the session
  const { text } = req.body as { text?: string };
  if (!text || text.trim().length === 0) {
    res.status(400).json(fail("text (session notes) is required in the request body"));
    return;
  }
  if (text.trim().length < LLM_MIN_LENGTH) {
    res.status(400).json(fail(`Notes are too short to summarise. Minimum ${LLM_MIN_LENGTH} characters required.`));
    return;
  }
  if (text.length > LLM_MAX_LENGTH) {
    res.status(413).json(fail(`Notes are too long. Maximum ${LLM_MAX_LENGTH} characters allowed.`));
    return;
  }

  try {
    const result = await llmService.summarize(text);

    // Persist generated summary back to the session
    await db.update(sessions).set({ summary: result.summary }).where(eq(sessions.id, sessionId));

    res.json(ok({ sessionId, topic: session.topic, summary: result.summary }));
  } catch (err: unknown) {
    console.error("[LLM] Summarize error:", err);
    const message = err instanceof Error ? err.message : "LLM request failed";
    res.status(502).json(fail(`LLM service error: ${message}`));
  }
});

// POST /llm/summarize — raw text summarisation (kept for direct use)
router.post("/summarize", authMiddleware, llmRateLimit, async (req, res) => {
  const parsed = summarizeSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json(fail("Validation error", parsed.error.flatten().fieldErrors));
    return;
  }

  const { text } = parsed.data;

  if (!text || text.trim().length === 0) {
    res.status(400).json(fail("text is required and cannot be empty"));
    return;
  }
  if (text.trim().length < LLM_MIN_LENGTH) {
    res.status(400).json(fail(`text is too short. Minimum ${LLM_MIN_LENGTH} characters required.`));
    return;
  }
  if (text.length > LLM_MAX_LENGTH) {
    res.status(413).json(fail(`text is too large. Maximum ${LLM_MAX_LENGTH} characters allowed.`));
    return;
  }

  try {
    const result = await llmService.summarize(text);
    res.json(ok(result));
  } catch (err: unknown) {
    console.error("[LLM] Summarize error:", err);
    const message = err instanceof Error ? err.message : "LLM request failed";
    res.status(502).json(fail(`LLM service error: ${message}`));
  }
});

export default router;
