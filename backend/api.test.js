import { test, before, after } from "node:test";
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
if (
  process.env.LMS_TEST !== "sample" ||
  !["localhost", "127.0.0.1"].includes(process.env.DB_HOST)
)
  throw Error(
    "Run only with LMS_TEST=sample on a disposable local sample database.",
  );
const { default: app } = await import("./server.js");
const { pool } = await import("./core.js");
const server = app.listen(0, "127.0.0.1");
await new Promise((resolve) => server.once("listening", resolve));
after(async () => {
  server.close();
  await pool.end();
});
async function call(path, token, method = "GET", body, expected = 200) {
  const form = body instanceof FormData;
  const headers = form ? {} : { "Content-Type": "application/json" };
  if (token) headers.Authorization = "Bearer " + token;
  const res = await fetch(
    "http://127.0.0.1:" + server.address().port + "/api/" + path,
    { method, headers, body: form ? body : JSON.stringify(body) },
  );
  const text = await res.text();
  assert.equal(
    res.status,
    expected,
    path + " " + (res.status >= 400 ? text.slice(0, 180) : res.status),
  );
  return res.headers.get("content-type").includes("json")
    ? JSON.parse(text).data
    : text;
}
const login = async (name) =>
  (
    await call("auth/login", null, "POST", {
      email: name + "@lms.com",
      password: "password",
    })
  ).token;
let admin, manager, user, other;
before(async () => {
  await call("health");
  [admin, manager, user, other] = await Promise.all(
    ["admin", "rohan.manager", "amit", "priya.manager"].map(login),
  );
});
test("JWT and administration permissions", async () => {
  await call("auth/me", "invalid", "GET", undefined, 401);
  assert.equal((await call("auth/me", user)).user.role, "user");
  await call("admin/ping", manager, "GET", undefined, 403);
  await call("admin/ping", admin);
  await call("admin/users/1/status", admin, "PATCH", {}, 409);
  assert.ok(
    (await call("admin/users?role=user&is_active=1", admin)).users.every(
      (u) => !u.password && u.role === "user",
    ),
  );
});
test("team and user lifecycle", async () => {
  const { team } = await call(
    "admin/teams",
    admin,
    "POST",
    { name: randomUUID() },
    201,
  );
  await call("admin/teams/" + team.id, admin, "PUT", { name: randomUUID() });
  await call("admin/teams", admin);
  const email = randomUUID() + "@example.com";
  const data = {
    name: "Demo",
    email,
    password: "test-pass",
    role: "user",
    team_id: 1,
  };
  const { user: u } = await call("admin/users", admin, "POST", data, 201);
  await call("admin/users/" + u.id, admin, "PUT", {
    ...data,
    name: "Edited",
    password: undefined,
  });
  await call("admin/teams/" + team.id + "/members", admin, "POST", {
    user_id: u.id,
  });
  const { token } = await call("auth/login", null, "POST", {
    email,
    password: data.password,
  });
  assert.equal((await call("auth/me", token)).user.team_id, team.id);
  await call("admin/users/" + u.id + "/status", admin, "PATCH");
  await call("auth/me", token, "GET", undefined, 401);
});
for (const [table, key] of [
  ["sources", "source"],
  ["statuses", "status"],
])
  test(table + " lifecycle", async () => {
    const base = "admin/" + table;
    await call(base, admin);
    const obj = (await call(base, admin, "POST", { name: randomUUID() }, 201))[
      key
    ];
    const path = base + "/" + obj.id;
    await call(path, admin, "PUT", { name: randomUUID() });
    await call(path + "/status", admin, "PATCH");
    assert.ok(
      !(await call("lookup/" + table, user))[table].some(
        (r) => r.id === obj.id,
      ),
    );
    await call(path, admin, "DELETE");
    await call(base + "/1", admin, "DELETE", undefined, 409);
  });
test("ownership, duplicate phones, locked transitions and deletion", async () => {
  const data = {
    name: "Demo User",
    country_code: "+91",
    phone: "900-" + Date.now().toString().slice(-9),
    source_id: 1,
    status_id: 1,
  };
  const { lead } = await call("leads", user, "POST", data, 201);
  const path = "leads/" + lead.id;
  await call("leads", user, "POST", { ...data, phone: lead.phone }, 409);
  await call(path, manager);
  await call(path, other, "GET", undefined, 403);
  await call(path, user, "PUT", { ...data, status_id: 2 }, 422);
  await call(path, user, "PUT", { ...data, name: "Edited" });
  assert.equal(
    (await call("leads?search=" + lead.phone, other)).pagination.totalRecords,
    0,
  );
  assert.equal(
    (await call("leads?search=" + lead.phone, manager)).pagination.totalRecords,
    1,
  );
  assert.equal((await call("lookup/users", user)).users.length, 1);
  await Promise.all(
    [2, 5].map((status_id) =>
      call(
        path + "/follow-ups",
        manager,
        "POST",
        {
          type: "Call",
          message: "Discussion",
          status_id,
          next_interaction_date: "2099-01-01T10:00",
        },
        201,
      ),
    ),
  );
  const { history } = await call(path + "/history", user);
  assert.equal(history.length, 3);
  assert.equal(history[0].old_status_id, history[1].new_status_id);
  assert.equal(
    history[0].new_status_id,
    (await call(path, user)).lead.status_id,
  );
  const dash = await call("dashboard", user);
  assert.equal(
    dash.summary.total_leads,
    (await call("leads", user)).pagination.totalRecords,
  );
  assert.ok(dash.upcoming_followups.some((f) => f.lead_id === lead.id));
  await call(path, user, "DELETE");
  await call(path, user, "GET", undefined, 404);
});
test("CSV access, duplicate, invalid row and safe export", async () => {
  await call("leads/export", user, "GET", undefined, 403);
  const template = await call("leads/import-template", manager);
  const phone = Date.now().toString(),
    row = "=Demo,+91," + phone + ",Website,New";
  const form = new FormData();
  form.append(
    "file",
    new Blob([[template.split("\r")[0], row, row, "bad"].join("\n")]),
    "test.csv",
  );
  const { summary } = await call("leads/import", manager, "POST", form);
  assert.deepEqual(summary, {
    total: 3,
    imported: 1,
    duplicate: 1,
    invalid: 1,
  });
  assert.match(await call("leads/export?search=" + phone, manager), /'=Demo/);
  assert.ok(!(await call("leads/export", other)).includes(phone));
});
test("React routes and API 404 stay separate", async () => {
  for (const path of ["/login", "/leads/1", "/admin/teams"]) {
    const response = await fetch(
      "http://127.0.0.1:" + server.address().port + path,
    );
    assert.equal(response.status, 200);
    assert.match(await response.text(), /id="root"/);
  }
  await call("unknown", admin, "GET", undefined, 404);
});
