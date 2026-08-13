import { config } from "dotenv";
import { defineConfig } from "prisma/config";

// Prefer .env over any shell DATABASE_URL (e.g. leftover localhost)
config({ path: ".env", override: true });

export default defineConfig({
  schema: "prisma/schema.prisma",
  migrations: {
    path: "prisma/migrations",
  },
  datasource: {
    url:
      process.env.DATABASE_URL ??
      "postgresql://podcastos:podcastos@localhost:5432/podcastos?schema=public",
  },
});
