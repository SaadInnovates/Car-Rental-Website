// Applies pending SQL migrations in ./drizzle. Safe to run on every deploy (Render pre-deploy command).
import { migrate } from "drizzle-orm/node-postgres/migrator";
import { db, closeDb } from "../src/db/client.js";

try {
  await migrate(db, { migrationsFolder: "./drizzle" });
  console.log("Migrations applied.");
} catch (err) {
  console.error("Migration failed:", err);
  process.exitCode = 1;
} finally {
  await closeDb();
}
