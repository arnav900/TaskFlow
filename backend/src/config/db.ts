import { PrismaClient } from "@prisma/client";
import { PrismaBetterSqlite3 } from "@prisma/adapter-better-sqlite3";

// Tell the adapter exactly where your database file lives
const adapter = new PrismaBetterSqlite3({
    url: process.env.DATABASE_URL || "file:./prisma/dev.db"
});

// Pass the adapter into the client
const prisma = new PrismaClient({ adapter });

export default prisma;