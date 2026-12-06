import { z } from "zod";

// Report field names only; configuration values may contain credentials.
function parseConfig<T extends z.ZodType>(schema: T, input: Record<string, string | undefined>): z.output<T> {
  const parsed = schema.safeParse(input);
  if (!parsed.success) {
    throw new Error(`Invalid server configuration: ${[...new Set(parsed.error.issues.map(i => i.path.join(".")))].join(", ")}`);
  }
  return parsed.data;
}

const schema = z.object({
  DATABASE_URL: z.string().url(),
});

const authSchema = z.object({
  BETTER_AUTH_SECRET: z.string().min(32),
  BETTER_AUTH_URL: z.string().url().optional(),
  // Comma-separated extra origins that may send auth requests, for example preview or test hosts.
  BETTER_AUTH_TRUSTED_ORIGINS: z
    .string()
    .default("")
    .transform((value) => value.split(",").map((origin) => origin.trim()).filter(Boolean)),
});

// Feature flags are opt-in: only the exact value "true" enables a flag. Flags never require other variables.
const featureFlagSchema = z.object({
  FEATURE_DESIGN_SYSTEM: z.string().optional(),
});

export function readFeatureFlags(input: Record<string, string | undefined> = process.env) {
  const parsed = featureFlagSchema.safeParse(input);
  return {
    designSystem: parsed.success && parsed.data.FEATURE_DESIGN_SYSTEM === "true",
  };
}

export function readEnv(input: Record<string, string | undefined> = process.env) {
  return parseConfig(schema, input);
}

export function readAuthEnv(input: Record<string, string | undefined> = process.env) {
  return parseConfig(authSchema, input);
}
