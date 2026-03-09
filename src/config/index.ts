import { readFileSync } from "fs";

function requireEnv(key: string): string {
  const val = process.env[key];
  if (!val) throw new Error(`Missing required environment variable: ${key}`);
  return val;
}

function optionalEnv(key: string): string | undefined {
  return process.env[key];
}

// Load Aiven CA cert from file path if provided
function loadAivenCaCert(): string | undefined {
  const certPath = optionalEnv("AIVEN_CA_CERT_PATH");
  if (certPath) {
    try {
      return readFileSync(certPath, "utf-8");
    } catch {
      throw new Error(`Cannot read Aiven CA cert from path: ${certPath}`);
    }
  }
  // Also support inline PEM via env
  return optionalEnv("AIVEN_CA_CERT");
}

export const config = {
  nodeEnv: process.env.NODE_ENV ?? "development",
  port: parseInt(process.env.PORT ?? "3000", 10),

  // Aiven PostgreSQL connection string
  // Format: postgresql://<user>:<password>@<host>:<port>/<database>?sslmode=require
  databaseUrl: requireEnv("DATABASE_URL"),

  // Aiven SSL certificate (required in production)
  aivenCaCert: loadAivenCaCert(),

  // JWT
  jwtSecret: requireEnv("JWT_SECRET"),
  jwtExpiresIn: process.env.JWT_EXPIRES_IN ?? "7d",

  // LLM — Google Gemini
  geminiApiKey: requireEnv("GEMINI_API_KEY"),
  llmModel: process.env.LLM_MODEL ?? "gemini-2.0-flash-lite",

  // Rate limiting for /llm/summarize
  llmRateLimitWindowMs: parseInt(
    process.env.LLM_RATE_LIMIT_WINDOW_MS ?? "60000",
    10
  ),
  llmRateLimitMax: parseInt(process.env.LLM_RATE_LIMIT_MAX ?? "10", 10),
} as const;
