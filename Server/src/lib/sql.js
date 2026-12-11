import { sql } from "drizzle-orm";

/**
 * A column written as "table"."column". Use it for the outer column in a correlated subquery:
 * Drizzle writes ${cars.id} as a bare "id" in single-table queries, and inside
 * `select … from car_images ci where ci.car_id = "id"` Postgres binds that to ci.id instead.
 */
export const qualified = (column) => sql`${column.table}.${sql.identifier(column.name)}`;

/** Escape LIKE/ILIKE wildcards so user input matches literally. */
export const likeEscape = (s) => s.replace(/[\\%_]/g, (c) => `\\${c}`);
export const contains = (s) => `%${likeEscape(s)}%`;

/** Today's date as YYYY-MM-DD (UTC), the format DATE columns use. */
export const todayIso = () => new Date().toISOString().slice(0, 10);

/** Inclusive number of days between two YYYY-MM-DD dates. */
export const daysBetween = (start, end) => Math.round((Date.parse(end) - Date.parse(start)) / 86_400_000) + 1;

/** Money math in integer cents: "49.99" × 3 → "149.97". */
export const multiplyMoney = (amount, times) => ((Math.round(Number(amount) * 100) * times) / 100).toFixed(2);

/** "149.97" → 14997. Exact for the 2-decimal strings Postgres returns for numeric(10,2). */
export const toCents = (amount) => Math.round(Number(amount) * 100);
