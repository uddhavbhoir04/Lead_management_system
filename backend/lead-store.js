import { sql, check, found, id, str, fail, transaction } from "./core.js";
export const joins =
  " FROM leads l JOIN users u ON u.id=l.created_by JOIN sources s ON s.id=l.source_id JOIN statuses st ON st.id=l.status_id ";
export const select =
  "SELECT l.*,u.name created_by_name,u.team_id owner_team_id,s.name source_name,st.name status_name" +
  joins;
export const history =
  "SELECT f.*,o.name old_status_name,n.name new_status_name,u.name created_by_name FROM follow_ups f JOIN statuses o ON o.id=f.old_status_id JOIN statuses n ON n.id=f.new_status_id JOIN users u ON u.id=f.created_by ";
export function scope(user, filters = {}) {
  let where = " WHERE l.deleted_at IS NULL",
    args = [];
  if (user.role !== "admin") {
    where += " AND (l.created_by=? OR u.team_id=?)";
    args.push(user.id, user.role === "manager" ? user.team_id : null);
  }
  for (const field of ["source_id", "status_id", "created_by"]) {
    if (field === "created_by" && user.role === "user") continue;
    if (Number(filters[field]) > 0) {
      where += " AND l." + field + "=?";
      args.push(id(filters[field], field));
    }
  }
  if (str(filters.search)) {
    where +=
      " AND (l.name LIKE ? OR l.phone LIKE ? OR CONCAT(l.country_code,l.phone) LIKE ?)";
    args.push(...Array(3).fill("%" + str(filters.search) + "%"));
  }
  for (const key of ["start_date", "end_date"]) {
    const date = str(filters[key]);
    if (/^\d{4}-\d\d-\d\d$/.test(date)) {
      where +=
        key === "start_date"
          ? " AND l.created_at>=?"
          : " AND l.created_at<DATE_ADD(?,INTERVAL 1 DAY)";
      args.push(date);
    }
  }
  return { where, args };
}
export async function getLead(user, n, q = sql) {
  const row = found(
    (
      await q(
        select +
          " WHERE l.deleted_at IS NULL AND l.id=?" +
          (q === sql ? "" : " FOR UPDATE"),
        [n],
      )
    )[0],
  );
  if (
    user.role !== "admin" &&
    row.created_by !== user.id &&
    !(
      user.role === "manager" &&
      user.team_id &&
      user.team_id === row.owner_team_id
    )
  )
    fail(403, "Access denied.");
  return row;
}
export async function active(q, table, value, key) {
  const n = id(value, key);
  check(
    (
      await q(
        "SELECT id FROM " +
          table +
          " WHERE id=? AND is_active=1 LOCK IN SHARE MODE",
        [n],
      )
    ).length,
    key,
    "Select an active " + key.replace("_id", "") + ".",
  );
  return n;
}
export async function saveLead(user, body, n = null, imported = false) {
  const name = str(body.name),
    country = str(body.country_code).replace(/\s/g, ""),
    phone = str(body.phone).replace(/[\s().-]/g, "");
  check(
    name.length >= 2 && name.length <= 150,
    "name",
    "Enter a name of 2–150 characters.",
  );
  check(
    /^\+\d{1,4}$/.test(country),
    "country_code",
    "Enter a country code such as +91.",
  );
  check(/^\d{7,15}$/.test(phone), "phone", "Phone must contain 7–15 digits.");
  return transaction(async (q) => {
    const source = await active(q, "sources", body.source_id, "source_id");
    if (n) {
      const old = await getLead(user, n, q);
      check(
        body.status_id == null || Number(body.status_id) === old.status_id,
        "status_id",
        "Change status with a follow-up.",
      );
      await q(
        "UPDATE leads SET name=?,country_code=?,phone=?,source_id=?,updated_at=UTC_TIMESTAMP() WHERE id=?",
        [name, country, phone, source, n],
      );
    } else {
      const status = await active(q, "statuses", body.status_id, "status_id");
      n = (
        await q(
          "INSERT INTO leads (name,country_code,phone,source_id,status_id,created_by,created_at,updated_at) VALUES (?,?,?,?,?,?,UTC_TIMESTAMP(),UTC_TIMESTAMP())",
          [name, country, phone, source, status, user.id],
        )
      ).insertId;
      await q(
        "INSERT INTO follow_ups (lead_id,old_status_id,new_status_id,type,message,created_by,created_at) VALUES (?,?,?,'Other',?,?,UTC_TIMESTAMP())",
        [
          n,
          status,
          status,
          imported
            ? "Lead imported via CSV."
            : "Lead created with initial status.",
          user.id,
        ],
      );
    }
    if (!imported) return (await q(select + " WHERE l.id=?", [n]))[0];
  });
}
