import fs from "fs";
import path from "path";
import { pool } from "./db";

async function initDatabase() {
  const schemaPath = path.join(process.cwd(), "sql", "schema.sql");
  const schema = fs.readFileSync(schemaPath, "utf8");
  await pool.query(schema);
  console.log("Database tables are ready");
  await pool.end();
}

initDatabase().catch((error) => {
  console.error(error);
  process.exit(1);
});