/**
 * @module config/env
 * @description Centralized, Zod-validated, and deeply frozen environment configuration.
 * Validates all required and development-only environment variables loaded from backend/.env.
 */

import dotenv from "dotenv";
import path from "path";
import { fileURLToPath } from "url";
import { z } from "zod";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Explicitly load .env from backend root
dotenv.config({ path: path.resolve(__dirname, "../../.env") });

/**
 * Parses a string duration (e.g. '15m', '7d', '24h', '60s') into milliseconds.
 *
 * @function parseDurationToMs
 * @param {string} [durationStr] - Formatted duration string.
 * @param {number} defaultMs - Fallback millisecond value if parsing fails.
 * @returns {number} Duration in milliseconds.
 */
export const parseDurationToMs = (durationStr, defaultMs) => {
  if (!durationStr || typeof durationStr !== "string") {
    return defaultMs;
  }
  const match = durationStr.trim().match(/^(\d+)([smhd])$/);
  if (!match) {
    return defaultMs;
  }
  const value = parseInt(match[1], 10);
  const unit = match[2];
  switch (unit) {
    case "s":
      return value * 1000;
    case "m":
      return value * 60 * 1000;
    case "h":
      return value * 60 * 60 * 1000;
    case "d":
      return value * 24 * 60 * 60 * 1000;
    default:
      return defaultMs;
  }
};

/**
 * Strict Zod schema validating backend environment variables.
 *
 * @type {import('zod').ZodObject<any>}
 */
const envSchema = z.object({
  PORT: z.coerce.number().default(4000),
  NODE_ENV: z
    .enum(["development", "production", "test"])
    .default("development"),
  CLIENT_ORIGIN: z.string().default("http://localhost:3000"),
  API_BASE_URL: z.string().default("http://localhost:4000/api/v1"),
  MONGO_URI: z.string().min(1, "MONGO_URI is required"),

  JWT_ACCESS_SECRET: z
    .string()
    .min(32, "JWT_ACCESS_SECRET must be at least 32 characters"),
  JWT_REFRESH_SECRET: z
    .string()
    .min(32, "JWT_REFRESH_SECRET must be at least 32 characters"),
  JWT_ACCESS_EXPIRES_IN: z.string().default("15m"),
  JWT_REFRESH_EXPIRES_IN: z.string().default("7d"),

  ADDIS_AI_API_KEY: z.string().optional().default(""),
});

/**
 * Validates an environment object against the Zod schema.
 *
 * @function validateEnv
 * @param {Record<string, any>} [envObj=process.env] - Environment dictionary to validate.
 * @returns {z.infer<typeof envSchema>} Parsed and validated environment configuration.
 * @throws {Error} If validation fails with detailed error descriptions.
 */
export const validateEnv = (envObj = process.env) => {
  const result = envSchema.safeParse(envObj);
  if (!result.success) {
    const errorDetails = result.error.issues
      .map((issue) => `[${issue.path.join(".")}]: ${issue.message}`)
      .join(", ");
    throw new Error(`[FATAL] Environment validation failed: ${errorDetails}`);
  }

  return result.data;
};

/** @typedef {import('zod').infer<typeof envSchema>} EnvConfig */

// Validate environment on initial load
const parsedEnv = validateEnv(process.env);

/**
 * Deeply frozen application environment configuration.
 * @constant
 * @type {Readonly<EnvConfig>}
 */
export const env = Object.freeze({
  PORT: parsedEnv.PORT,
  NODE_ENV: parsedEnv.NODE_ENV,
  CLIENT_ORIGIN: parsedEnv.CLIENT_ORIGIN,
  API_BASE_URL: parsedEnv.API_BASE_URL,
  MONGO_URI: parsedEnv.MONGO_URI,

  JWT_ACCESS_SECRET: parsedEnv.JWT_ACCESS_SECRET,
  JWT_REFRESH_SECRET: parsedEnv.JWT_REFRESH_SECRET,
  JWT_ACCESS_EXPIRES_IN: parsedEnv.JWT_ACCESS_EXPIRES_IN,
  JWT_REFRESH_EXPIRES_IN: parsedEnv.JWT_REFRESH_EXPIRES_IN,

  ADDIS_AI_API_KEY: parsedEnv.ADDIS_AI_DEVELOPMENT_ONLY_API_KEY,
});

export default env;
