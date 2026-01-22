import * as dotenv from 'dotenv';
import { defineConfig } from 'drizzle-kit';

dotenv.config();

export default defineConfig({
    schema: './db/schema-pg.ts',
    out: './drizzle-pg',
    dialect: 'postgresql',
    dbCredentials: {
        url: process.env.DATABASE_URL!,
        ssl: false, // Disable SSL for local PostgreSQL
    },
});
