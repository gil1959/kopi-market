import fs from "fs";
import path from "path";
import { PrismaClient } from "@prisma/client";

function resolveDatabaseUrl(): string | undefined {
  // On Vercel serverless, copy the bundled demo SQLite DB to writable /tmp once per cold start
  if (process.env.VERCEL === "1" && (!process.env.DATABASE_URL || process.env.DATABASE_URL.startsWith("file:"))) {
    const tmpPath = "/tmp/titipkopi.db";
    if (!fs.existsSync(tmpPath)) {
      const candidates = [
        path.join(process.cwd(), "prisma", "dev.db"),
        path.join(process.cwd(), "prisma", "seed.db"),
      ];
      const source = candidates.find((p) => fs.existsSync(p));
      if (source) {
        fs.copyFileSync(source, tmpPath);
      }
    }
    return `file:${tmpPath}`;
  }
  return process.env.DATABASE_URL;
}

const globalForPrisma = globalThis as unknown as {
  prisma: PrismaClient | undefined;
};

const resolvedUrl = resolveDatabaseUrl();

export const prisma =
  globalForPrisma.prisma ??
  new PrismaClient({
    ...(resolvedUrl ? { datasources: { db: { url: resolvedUrl } } } : {}),
    log: process.env.NODE_ENV === "development" ? ["error", "warn"] : ["error"],
  });

if (process.env.NODE_ENV !== "production") {
  globalForPrisma.prisma = prisma;
}
