import mysql from "mysql2/promise";
const env = process.env;
if (
  !env.DB_NAME ||
  !env.DB_USER ||
  !env.JWT_SECRET ||
  env.JWT_SECRET.length < 32
)
  throw Error(
    "Configure DB_NAME, DB_USER and a JWT_SECRET of at least 32 characters",
  );
export const pool = mysql.createPool({
  host: env.DB_HOST || "localhost",
  port: Number(env.DB_PORT || 3306),
  user: env.DB_USER,
  password: env.DB_PASSWORD,
  database: env.DB_NAME,
  socketPath: env.DB_SOCKET || undefined,
  dateStrings: true,
  connectionLimit: 8,
  ssl:
    env.DB_SSL === "true"
      ? { rejectUnauthorized: true, ca: env.DB_CA?.replaceAll("\\n", "\n") }
      : undefined,
});
export async function sql(statement, params = [], db = pool) {
  return (await db.execute(statement, params))[0];
}
export async function transaction(work) {
  const db = await pool.getConnection();
  try {
    await db.beginTransaction();
    const result = await work((s, p) => sql(s, p, db));
    await db.commit();
    return result;
  } catch (e) {
    await db.rollback();
    throw e;
  } finally {
    db.release();
  }
}
export function fail(status, message, key) {
  throw Object.assign(new Error(message), {
    http: status,
    errors: key ? { [key]: message } : undefined,
  });
}
export function check(valid, key, message) {
  if (!valid) fail(422, message, key);
}
export function str(v) {
  return typeof v === "string" ? v.trim() : "";
}
export function id(v, key = "id") {
  const n = Number(v);
  check(
    Number.isSafeInteger(n) && n > 0 && n <= 4294967295,
    key,
    "Invalid " + key,
  );
  return n;
}
export function found(row) {
  return row || fail(404, "Record not found.");
}
export function ok(res, data = null, message = "Success", code = 200) {
  res.status(code).json({ success: true, message, data });
}
export function roles(...list) {
  return (req, res, next) =>
    list.includes(req.user.role) ? next() : fail(403, "Access denied.");
}
