import { defineConfig } from "drizzle-kit";
import { config } from "dotenv";

config({ path: ".env" });

// Allow Aiven's self-signed CA cert during drizzle-kit operations
process.env.NODE_TLS_REJECT_UNAUTHORIZED = "0";

export default defineConfig({
  schema: "./src/db/schema.ts",
  out: "./drizzle",
  dialect: "postgresql",
  dbCredentials: {
    url: process.env.DATABASE_URL!,
  },
  verbose: true,
  strict: true,
});
