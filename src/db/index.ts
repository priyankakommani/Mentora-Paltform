import { drizzle } from "drizzle-orm/node-postgres";
import { Pool } from "pg";
import * as schema from "./schema";
import { config } from "../config";

// Aiven PostgreSQL requires SSL — the CA cert path can be set via
// AIVEN_CA_CERT env var (path to ca.pem downloaded from Aiven console),
// or SSL validation can be disabled for dev with PGSSLMODE=no-verify.
// Strip sslmode from URL — SSL is controlled by the ssl object below.
// New versions of pg-connection-string treat sslmode=require as verify-full,
// which overrides rejectUnauthorized: false.
const connectionString = config.databaseUrl.replace(/[?&]sslmode=[^&]*/g, "");

const pool = new Pool({
  connectionString,
  ssl:
    config.nodeEnv === "production"
      ? { rejectUnauthorized: true, ca: config.aivenCaCert }
      : { rejectUnauthorized: false }, // dev/staging: accept self-signed
  max: 10,
  idleTimeoutMillis: 30_000,
  connectionTimeoutMillis: 5_000,
});

pool.on("error", (err) => {
  console.error("[DB] Unexpected pool error:", err);
});

export const db = drizzle(pool, { schema });

export type DB = typeof db;
