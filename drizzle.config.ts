import type { Config } from "drizzle-kit";

export default {
  schema: "./db/schema.ts",
  out: "./drizzle",
  dialect: "postgresql",
  dbCredentials: {
    host: "localhost",
    port: 5432,
    user: "bang.pham",
    password: "Bangpham2501%23",
    database: "foody-test",
    ssl: false, // Disable SSL for local PostgreSQL
  },
} satisfies Config;