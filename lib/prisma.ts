import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "../generated/prisma/client";

const connectionString = process.env.DATABASE_URL;
if (!connectionString) throw new Error("DATABASE_URL is not configured");

const runtime = globalThis as typeof globalThis & { prisma?: PrismaClient };
const adapter = new PrismaPg({ connectionString });

export const prisma = runtime.prisma ?? new PrismaClient({ adapter });
if (process.env.NODE_ENV !== "production") runtime.prisma = prisma;
