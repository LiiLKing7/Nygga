import { mkdirSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { DatabaseSync } from "node:sqlite";
import express from "express";

export function createStats() {
  const filename = resolve(process.env.ANALYTICS_DB || ".data/analytics.sqlite");
  mkdirSync(dirname(filename), { recursive: true });

  const db = new DatabaseSync(filename);
  db.exec(`
    PRAGMA busy_timeout = 5000;
    CREATE TABLE IF NOT EXISTS visitors (
      id TEXT PRIMARY KEY,
      confirmed INTEGER NOT NULL DEFAULT 0,
      declined INTEGER NOT NULL DEFAULT 0
    );
  `);

  const record = db.prepare(`
    INSERT INTO visitors (id, confirmed, declined) VALUES (?, ?, ?)
    ON CONFLICT(id) DO UPDATE SET
      confirmed = MAX(visitors.confirmed, excluded.confirmed),
      declined = MAX(visitors.declined, excluded.declined)
  `);
  const totals = db.prepare(`
    SELECT COUNT(*) AS visitors,
      COALESCE(SUM(confirmed), 0) AS confirms,
      COALESCE(SUM(declined), 0) AS declines
    FROM visitors
  `);

  const router = express();
  router.use((_, response, next) => {
    response.set("Cache-Control", "no-store");
    next();
  });
  router.get("/", (_, response) => response.json(totals.get()));
  router.post("/", express.json({ limit: "1kb" }), (request, response) => {
    const { visitor, event } = request.body ?? {};
    if (typeof visitor !== "string" || !/^[0-9a-f]{32}$/.test(visitor) ||
        !["visit", "confirm", "decline"].includes(event)) {
      return response.status(400).json({ error: "Invalid analytics event" });
    }

    record.run(visitor, Number(event === "confirm"), Number(event === "decline"));
    response.json(totals.get());
  });
  return { router, close: () => db.close() };
}
