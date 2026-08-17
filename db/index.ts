import { drizzle } from "drizzle-orm/postgres-js";
import postgres from "postgres";
import * as schema from "./schema";

const databaseUrl = process.env.DATABASE_URL;
if (!databaseUrl) throw new Error("DATABASE_URL is not configured");

const runtime = globalThis as typeof globalThis & { locavaSql?: ReturnType<typeof postgres> };
const sql = runtime.locavaSql ?? postgres(databaseUrl, { max: 10, prepare: false, idle_timeout: 20 });
if (process.env.NODE_ENV !== "production") runtime.locavaSql = sql;

export const db = drizzle(sql, { schema });
