export function testDatabaseUrl(env: Record<string, string | undefined> = process.env) {
  const value = env.TEST_DATABASE_URL;
  if (!value || env.ALLOW_TEST_DATABASE_RESET !== "true") throw new Error("Explicit test database reset consent is required");
  const url = new URL(value);
  if (!["localhost", "127.0.0.1", "postgres", "postgres-test"].includes(url.hostname) || !url.pathname.endsWith("_test")) {
    throw new Error("Tests require a local database whose name ends with _test");
  }
  return value;
}
