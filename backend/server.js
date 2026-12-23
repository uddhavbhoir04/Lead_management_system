import express from "express";
import cors from "cors";
import jwt from "jsonwebtoken";
import bcrypt from "bcryptjs";
import { rateLimit } from "express-rate-limit";
import { sql, fail, ok, str, roles } from "./core.js";
import admin from "./admin.js";
import leads from "./leads.js";
import { existsSync } from "node:fs";
import { fileURLToPath } from "node:url";
const app = express(),
  api = express.Router();
const {
  JWT_SECRET,
  FRONTEND_URL = "http://localhost:5173",
} = process.env;
app.disable("x-powered-by");
if (process.env.RENDER === "true") app.set("trust proxy", 1);
app.use(
  "/api",
  cors({ origin: FRONTEND_URL.split(",").map((s) => s.trim()) }),
  express.json(),
  api,
);
api.get("/health", async (req, res) => {
  await sql("SELECT 1");
  ok(
    res,
    { status: "ok", timestamp: new Date().toISOString() },
    "Lead Management System API is running.",
  );
});
const fields = "id,name,email,is_active,team_id,role";
api.post(
  "/auth/login",
  rateLimit({ windowMs: 60000, limit: 30, skipSuccessfulRequests: true }),
  async (req, res) => {
    const { email, password } = req.body || {};
    const [row] = await sql(
      "SELECT " + fields + ",password FROM users WHERE email=?",
      [str(email)],
    );
    if (
      !row ||
      typeof password !== "string" ||
      !(await bcrypt.compare(password, row.password.replace(/^\$2y/, "$2b")))
    )
      fail(401, "Invalid email or password.");
    if (!row.is_active) fail(403, "Account disabled.");
    const { password: hash, ...user } = row;
    const expires_in = Number(process.env.JWT_EXPIRATION || 3600);
    const token = jwt.sign({ sub: String(user.id) }, JWT_SECRET, {
      expiresIn: expires_in,
      algorithm: "HS256",
    });
    ok(res, { token, expires_in, user }, "Login successful.");
  },
);
api.use(async (req, res, next) => {
  let payload;
  try {
    payload = jwt.verify(
      /^Bearer (\S+)$/i.exec(req.get("authorization"))?.[1],
      JWT_SECRET,
      { algorithms: ["HS256"] },
    );
  } catch {
    fail(401, "Please sign in again.");
  }
  if (!/^\d+$/.test(payload.sub)) fail(401, "Invalid session.");
  const [user] = await sql(
    "SELECT " + fields + " FROM users WHERE id=? AND is_active=1",
    [payload.sub],
  );
  if (!user) fail(401, "Account unavailable.");
  req.user = user;
  next();
});
api.get("/auth/me", (req, res) => ok(res, { user: req.user }));
api.use("/admin", roles("admin"), admin);
api.use(leads);
api.use(() => fail(404, "Endpoint not found."));
const dist = fileURLToPath(new URL("../frontend/dist/", import.meta.url));
if (existsSync(dist + "index.html")) {
  app.use(express.static(dist));
  app.get("/{*path}", (req, res) => res.sendFile(dist + "index.html"));
}
app.use((err, req, res, next) => {
  let status = err.http,
    message = err.message;
  if (!status) {
    const mapped = {
      ER_DUP_ENTRY: [409, "A record with these details already exists."],
      ER_ROW_IS_REFERENCED_2: [409, "Record in use. Deactivate it instead."],
      ER_NO_REFERENCED_ROW_2: [422, "Referenced record does not exist."],
      LIMIT_FILE_SIZE: [413, "Maximum CSV size is 2 MB."],
    }[err.code];
    [status, message] =
      mapped ||
      (err.name === "MulterError" || err.status === 400 || err.status === 413
        ? [err.status || 400, "Invalid request."]
        : [500, "Server error."]);
    if (status === 500) console.error(err.code || err.name);
  }
  res
    .status(status)
    .json({ success: false, message, data: null, errors: err.errors });
});
export default app;
