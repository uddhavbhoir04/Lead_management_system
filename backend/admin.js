import { Router } from "express";
import bcrypt from "bcryptjs";
import { sql, transaction, found, ok, str, fail, check, id } from "./core.js";
const router = Router();
export default router;
router.get("/ping", (req, res) => ok(res, null, "Admin access verified."));
function validName(body) {
  const name = str(body?.name);
  check(
    name.length >= 2 && name.length <= 100,
    "name",
    "Name must contain 2–100 characters.",
  );
  return name;
}
// Only these fixed identifiers are interpolated into SQL.
for (const [table, key] of [
  ["sources", "source"],
  ["statuses", "status"],
  ["teams", "team"],
]) {
  const path = "/" + table;
  const find = async (n) =>
    found((await sql("SELECT * FROM " + table + " WHERE id=?", [n]))[0]);
  router.get(path, async (req, res) =>
    ok(res, {
      [table]: await sql(
        table === "teams"
          ? "SELECT t.*, (SELECT COUNT(*) FROM users WHERE team_id=t.id) member_count FROM teams t ORDER BY name"
          : "SELECT * FROM " + table + " ORDER BY id",
      ),
    }),
  );
  router.post(path, async (req, res) => {
    const result = await sql(
      "INSERT INTO " +
        table +
        " (name,created_at,updated_at) VALUES (?,UTC_TIMESTAMP(),UTC_TIMESTAMP())",
      [validName(req.body)],
    );
    ok(res, { [key]: await find(result.insertId) }, "Created.", 201);
  });
  router.put(path + "/:id", async (req, res) => {
    const n = id(req.params.id);
    await sql(
      "UPDATE " + table + " SET name=?,updated_at=UTC_TIMESTAMP() WHERE id=?",
      [validName(req.body), n],
    );
    ok(res, { [key]: await find(n) }, "Updated.");
  });
  if (table === "teams") continue;
  router.patch(path + "/:id/status", async (req, res) => {
    const n = id(req.params.id);
    await sql(
      "UPDATE " +
        table +
        " SET is_active=1-is_active,updated_at=UTC_TIMESTAMP() WHERE id=?",
      [n],
    );
    ok(res, { [key]: await find(n) }, "Status updated.");
  });
  router.delete(path + "/:id", async (req, res) => {
    if (
      !(await sql("DELETE FROM " + table + " WHERE id=?", [id(req.params.id)]))
        .affectedRows
    )
      fail(404, "Record not found.");
    ok(res, null, "Deleted.");
  });
}
router.post("/teams/:id/members", async (req, res) => {
  const team = id(req.params.id),
    user = id(req.body?.user_id, "user_id");
  await transaction(async (q) => {
    found((await q("SELECT id FROM teams WHERE id=? FOR UPDATE", [team]))[0]);
    const row = found(
      (await q("SELECT role FROM users WHERE id=? FOR UPDATE", [user]))[0],
    );
    check(row.role !== "admin", "user_id", "Assign only managers or users.");
    await q(
      "UPDATE users SET team_id=?,updated_at=UTC_TIMESTAMP() WHERE id=?",
      [team, user],
    );
  });
  ok(res, null, "Member assigned.");
});
const safe =
  "SELECT u.id,u.name,u.email,u.role,u.team_id,t.name team_name,u.is_active,u.created_at,u.updated_at FROM users u LEFT JOIN teams t ON u.team_id=t.id";
router.get("/users", async (req, res) => {
  const { role, is_active, search } = req.query;
  let query = safe + " WHERE 1=1",
    args = [];
  if (str(role)) {
    query += " AND u.role=?";
    args.push(role);
  }
  if (["0", "1"].includes(is_active)) {
    query += " AND u.is_active=?";
    args.push(is_active);
  }
  if (str(search)) {
    query += " AND (u.name LIKE ? OR u.email LIKE ?)";
    args.push(...Array(2).fill("%" + str(search) + "%"));
  }
  ok(res, { users: await sql(query + " ORDER BY u.id DESC", args) });
});
async function save(req, res) {
  const n = req.params.id ? id(req.params.id) : null,
    toggle = req.method === "PATCH",
    body = req.body || {};
  let hash;
  if (!toggle && (!n || body.password)) {
    check(
      typeof body.password === "string" &&
        body.password.length >= 6 &&
        Buffer.byteLength(body.password) <= 72,
      "password",
      "Use at least 6 characters and at most 72 bytes.",
    );
    hash = await bcrypt.hash(body.password, 12);
  }
  const user = await transaction(async (q) => {
    const admins = await q(
      "SELECT id FROM users WHERE role='admin' AND is_active=1 ORDER BY id FOR UPDATE",
    );
    const old = n
      ? found(
          (
            await q("SELECT role,is_active FROM users WHERE id=? FOR UPDATE", [
              n,
            ])
          )[0],
        )
      : {};
    const active = toggle
      ? 1 - old.is_active
      : Number(body.is_active ?? old.is_active ?? 1);
    const role = toggle ? old.role : body.role;
    check([0, 1].includes(active), "is_active", "Invalid status.");
    if (
      admins.length === 1 &&
      admins[0].id === n &&
      (!active || role !== "admin")
    )
      fail(409, "Keep at least one active administrator.");
    let userId = n;
    if (toggle)
      await q(
        "UPDATE users SET is_active=?, updated_at=UTC_TIMESTAMP() WHERE id=?",
        [active, n],
      );
    else {
      const name = validName(body),
        email = str(body.email).toLowerCase();
      check(
        email.length <= 150 && /^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email),
        "email",
        "Enter a valid email.",
      );
      check(
        ["admin", "manager", "user"].includes(role),
        "role",
        "Invalid role.",
      );
      const team = body.team_id ? id(body.team_id, "team_id") : null;
      check(
        team
          ? (await q("SELECT id FROM teams WHERE id=?", [team])).length
          : role === "admin",
        "team_id",
        "Choose a valid team.",
      );
      const args = [name, email, role, team, active, hash ?? null];
      if (n)
        await q(
          "UPDATE users SET name=?,email=?,role=?,team_id=?,is_active=?,password=COALESCE(?,password),updated_at=UTC_TIMESTAMP() WHERE id=?",
          [...args, n],
        );
      else
        userId = (
          await q(
            "INSERT INTO users (name,email,role,team_id,is_active,password,created_at,updated_at) VALUES (?,?,?,?,?,?,UTC_TIMESTAMP(),UTC_TIMESTAMP())",
            args,
          )
        ).insertId;
    }
    return (await q(safe + " WHERE u.id=?", [userId]))[0];
  });
  ok(res, { user }, "User saved.", n ? 200 : 201);
}
router.post("/users", save);
router.put("/users/:id", save);
router.patch("/users/:id/status", save);
