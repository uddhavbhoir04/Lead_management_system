import { Router } from "express";
import multer from "multer";
import { parse } from "csv-parse/sync";
import { stringify } from "csv-stringify/sync";
import { sql, check, ok, fail, str } from "./core.js";
import { select, scope, saveLead } from "./lead-store.js";
const router = Router(),
  headers = ["name", "country_code", "phone", "source", "status"];
export default router;
function download(res, name, rows) {
  res
    .attachment(name)
    .type("text/csv")
    .send(stringify(rows, { bom: true, record_delimiter: "windows" }));
}
router.get("/import-template", (req, res) =>
  download(res, "lead_template.csv", [
    headers,
    ["Aarav Mehta", "+91", "9811009901", "Website", "New"],
    ["Sophia Carter", "+1", "4155550199", "Facebook", "Contacted"],
  ]),
);
router.get("/export", async (req, res) => {
  const { where, args } = scope(req.user, req.query);
  const rows = await sql(
    select + where + " ORDER BY l.created_at DESC,l.id DESC",
    args,
  );
  const safe = (v) => (/^\s*[=+@-]|^[\r\n\t]/.test(v) ? "'" + v : v);
  download(res, "leads.csv", [
    [
      "Name",
      "Country Code",
      "Phone",
      "Source",
      "Status",
      "Created By",
      "Created At",
      "Updated At",
    ],
    ...rows.map((l) =>
      [
        l.name,
        l.country_code,
        l.phone,
        l.source_name,
        l.status_name,
        l.created_by_name,
        l.created_at,
        l.updated_at,
      ].map(safe),
    ),
  ]);
});
const upload = multer({ limits: { fileSize: 2097152, files: 1, fields: 0 } });
router.post("/import", upload.single("file"), async (req, res) => {
  check(
    req.file && /\.csv$/i.test(req.file.originalname),
    "file",
    "Choose a CSV file.",
  );
  let rows;
  try {
    rows = parse(req.file.buffer, {
      bom: true,
      trim: true,
      skip_empty_lines: true,
      relax_column_count: true,
      to: 1002,
    });
  } catch {
    fail(422, "Malformed CSV.");
  }
  check(
    rows
      .shift()
      ?.map((v) => v.toLowerCase())
      .join(",") === headers.join(","),
    "file",
    "Use the template columns.",
  );
  check(rows.length && rows.length <= 1000, "file", "Import 1–1000 rows.");
  const lookup = async (table) =>
    new Map(
      (await sql("SELECT id,name FROM " + table + " WHERE is_active=1")).map(
        (r) => [r.name.toLowerCase(), r.id],
      ),
    );
  const sources = await lookup("sources"),
    statuses = await lookup("statuses");
  const errors = [],
    summary = { total: rows.length, imported: 0, invalid: 0, duplicate: 0 };
  for (const [i, cols] of rows.entries()) {
    try {
      check(cols.length === 5, "file", "Expected 5 columns.");
      const [name, country_code, phone, source, status] = cols.map(str);
      await saveLead(
        req.user,
        {
          name,
          country_code,
          phone,
          source_id: sources.get(source.toLowerCase()),
          status_id: statuses.get(status.toLowerCase()),
        },
        null,
        true,
      );
      summary.imported++;
    } catch (e) {
      const duplicate = e.code === "ER_DUP_ENTRY";
      if (!duplicate && !e.http) throw e;
      summary[duplicate ? "duplicate" : "invalid"]++;
      errors.push({
        row: i + 2,
        reason: duplicate ? "Duplicate phone number." : e.message,
      });
    }
  }
  ok(res, { summary, errors }, "CSV import completed.");
});
