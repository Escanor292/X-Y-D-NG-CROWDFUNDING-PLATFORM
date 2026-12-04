import NextAuth from "next-auth";
import { authConfig } from "@/auth.config";

/** JWT session for middleware. Does not pull in Prisma, bcrypt, or ioredis — Edge cannot bundle those packages. */
export const { auth } = NextAuth(authConfig);
