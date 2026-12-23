import { Router } from "express";
import { sql, transaction, ok, id, check, str, roles } from "./core.js";
import {
  joins,
  select,
  history,
  scope,
  saveLead,
  getLead,
  active,
} from "./lead-store.js";
import csv from "./csv.js";
const router = Router();
export default router;
for (const table of ["statuses", "sources"]) {
  router.get("/lookup/" + table, async (req, res) =>
    ok(res, {
      [table]: await sql(
        "SELECT id,name FROM " + table + " WHERE is_active=1 ORDER BY id",
      ),
    }),
  );
}
router.get("/lookup/users", async ({ user }, res) =>
  ok(res, {
    users: await sql(
      "SELECT id,name,role FROM users WHERE is_active=1 AND (?='admin' OR id=? OR team_id=?) ORDER BY name",
      [user.role, user.id, user.role === "manager" ? user.team_id : null],
    ),
  }),
);
router.get("/dashboard", async ({ user }, res) => {
  const { where, args } = scope(user);
  function counts(table, key) {
    return sql(
      "SELECT t.id,t.name,t.is_active,COALESCE(c.amount,0) lead_count FROM " +
        table +
        " t LEFT JOIN (SELECT l." +
        key +
        " k,COUNT(*) amount" +
        joins +
        where +
        " GROUP BY l." +
        key +
        ") c ON c.k=t.id ORDER BY t.id",
      args,
    );
  }
  const [status_counts, source_counts, recent_leads, upcoming_followups] =
    await Promise.all([
      counts("statuses", "status_id"),
      counts("sources", "source_id"),
      sql(
        select + where + " ORDER BY l.created_at DESC,l.id DESC LIMIT 5",
        args,
      ),
      sql(
        "SELECT f.id,f.lead_id,l.name lead_name,l.country_code,l.phone,f.type,f.message,f.next_interaction_date,st.name status_name" +
          joins +
          "JOIN follow_ups f ON f.lead_id=l.id" +
          where +
          " AND f.id=(SELECT MAX(last_f.id) FROM follow_ups last_f WHERE last_f.lead_id=l.id) AND f.next_interaction_date>=UTC_TIMESTAMP() ORDER BY f.next_interaction_date LIMIT 5",
        args,
      ),
    ]);
  const total_leads = status_counts.reduce(
    (a, b) => a + Number(b.lead_count),
    0,
  );
  const converted_leads = Number(
    status_counts.find((s) => s.id === 5)?.lead_count || 0,
  );
  ok(res, {
    status_counts,
    source_counts,
    recent_leads,
    upcoming_followups,
    summary: {
      total_leads,
      converted_leads,
      conversion_rate: total_leads
        ? Math.round((1000 * converted_leads) / total_leads) / 10
        : 0,
    },
  });
});
router.use(
  ["/leads/import", "/leads/export", "/leads/import-template"],
  roles("admin", "manager"),
);
router.use("/leads", csv);
router.get("/leads", async ({ user, query }, res) => {
  const { where, args } = scope(user, query);
  const currentPage = Math.min(
      10000000,
      Math.max(1, parseInt(query.page) || 1),
    ),
    limit = Math.max(1, Math.min(100, parseInt(query.limit) || 10));
  const [{ totalRecords }] = await sql(
    "SELECT COUNT(*) totalRecords" + joins + where,
    args,
  );
  const leads = await sql(
    select +
      where +
      " ORDER BY l.created_at DESC,l.id DESC LIMIT " +
      limit +
      " OFFSET " +
      (currentPage - 1) * limit,
    args,
  );
  ok(res, {
    leads,
    pagination: {
      currentPage,
      limit,
      totalRecords,
      totalPages: Math.max(1, Math.ceil(totalRecords / limit)),
    },
  });
});
router.post("/leads", async (req, res) =>
  ok(
    res,
    { lead: await saveLead(req.user, req.body || {}) },
    "Lead created.",
    201,
  ),
);
router.get("/leads/:id", async (req, res) =>
  ok(res, { lead: await getLead(req.user, id(req.params.id)) }),
);
router.put("/leads/:id", async (req, res) =>
  ok(
    res,
    { lead: await saveLead(req.user, req.body || {}, id(req.params.id)) },
    "Lead updated.",
  ),
);
router.delete("/leads/:id", async (req, res) => {
  const n = id(req.params.id);
  await transaction(async (q) => {
    await getLead(req.user, n, q);
    await q(
      "UPDATE leads SET deleted_at=UTC_TIMESTAMP(),updated_at=UTC_TIMESTAMP() WHERE id=?",
      [n],
    );
  });
  ok(res, null, "Lead deleted.");
});
router.get("/leads/:id/history", async (req, res) => {
  const lead = await getLead(req.user, id(req.params.id));
  ok(res, {
    history: await sql(
      history + " WHERE f.lead_id=? ORDER BY f.created_at DESC,f.id DESC",
      [lead.id],
    ),
  });
});
router.post("/leads/:id/follow-ups", async (req, res) => {
  const body = req.body || {},
    type = str(body.type),
    message = str(body.message);
  check(
    ["Call", "Meeting", "Email", "Site Visit", "Other"].includes(type),
    "type",
    "Choose a follow-up type.",
  );
  check(
    message && Buffer.byteLength(message) <= 65535,
    "message",
    "Enter a follow-up message.",
  );
  let date = str(body.next_interaction_date).replace("T", " ");
  if (date) {
    if (date.length === 16) date += ":00";
    const d = new Date(date.replace(" ", "T") + "Z");
    check(
      /^\d{4}-\d\d-\d\d \d\d:\d\d:\d\d$/.test(date) &&
        Number.isFinite(+d) &&
        d.toISOString().slice(0, 19).replace("T", " ") === date,
      "next_interaction_date",
      "Invalid date.",
    );
  }
  const follow_up = await transaction(async (q) => {
    const lead = await getLead(req.user, id(req.params.id), q);
    const status = await active(q, "statuses", body.status_id, "status_id");
    const result = await q(
      "INSERT INTO follow_ups (lead_id,old_status_id,new_status_id,type,message,next_interaction_date,created_by,created_at) VALUES (?,?,?,?,?,?,?,UTC_TIMESTAMP())",
      [
        lead.id,
        lead.status_id,
        status,
        type,
        message,
        date || null,
        req.user.id,
      ],
    );
    await q(
      "UPDATE leads SET status_id=?,updated_at=UTC_TIMESTAMP() WHERE id=?",
      [status, lead.id],
    );
    return (await q(history + " WHERE f.id=?", [result.insertId]))[0];
  });
  ok(res, { follow_up }, "Follow-up recorded.", 201);
});
