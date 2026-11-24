#!/usr/bin/env node
/**
 * Base de datos PostgreSQL local, sin Docker.
 *
 * Descarga/usa binarios de PostgreSQL mediante `embedded-postgres`, crea el
 * clúster en ./data/pg (ignorado por git) y deja el servidor corriendo hasta
 * que se detenga con Ctrl+C.
 *
 *   npm run db:start        # terminal 1
 *   npm run setup           # terminal 2 (push + seed)
 *   npm run dev             # terminal 2
 */
import EmbeddedPostgres from "embedded-postgres";
import { existsSync } from "node:fs";
import { resolve } from "node:path";

const databaseDir = resolve(process.cwd(), "data/pg");
const database = process.env.PGDATABASE ?? "tallerpro";

const pg = new EmbeddedPostgres({
  databaseDir,
  port: 5432,
  user: "tallerpro",
  password: "tallerpro",
  persistent: true,
  autoRehydrateSymlinks: true,
  onLog: (message) => {
    if (process.env.PG_LOG === "1") console.log(message);
  },
  onError: (error) => console.error(error),
});

async function ensureDatabase() {
  const client = pg.getPgClient("postgres");
  await client.connect();
  try {
    const result = await client.query("SELECT 1 FROM pg_database WHERE datname = $1", [database]);
    if (result.rowCount === 0) {
      await client.query(`CREATE DATABASE "${database.replaceAll('"', '""')}"`);
      console.log(`✔ Base de datos "${database}" creada`);
    }
  } finally {
    await client.end();
  }
}

async function main() {
  if (!existsSync(`${databaseDir}/PG_VERSION`)) {
    console.log("→ Inicializando clúster PostgreSQL en ./data/pg …");
    await pg.initialise();
  }

  await pg.start();
  await ensureDatabase();

  console.log("");
  console.log("  TallerPro · PostgreSQL local");
  console.log("  ─────────────────────────────────────────────");
  console.log("  Host      localhost:5432");
  console.log("  Database  tallerpro");
  console.log("  User      tallerpro");
  console.log("  Password  tallerpro");
  console.log("  DATABASE_URL ya está configurada en .env");
  console.log("");
  console.log("  Ctrl+C para detener la base de datos.");
}

let stopping = false;
async function shutdown() {
  if (stopping) return;
  stopping = true;
  console.log("\n→ Deteniendo PostgreSQL …");
  try {
    await pg.stop();
  } catch {
    // El proceso ya pudo haberse detenido.
  }
  process.exit(0);
}

process.on("SIGINT", shutdown);
process.on("SIGTERM", shutdown);

main().catch(async (error) => {
  console.error(error);
  await shutdown();
});
