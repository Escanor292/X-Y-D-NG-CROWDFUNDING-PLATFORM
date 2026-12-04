import NextAuth from "next-auth";
import Credentials from "next-auth/providers/credentials";
import { PrismaAdapter } from "@auth/prisma-adapter";
import { headers } from "next/headers";
import { prisma } from "./prisma";
import { authConfig } from "@/auth.config";
import bcrypt from "bcryptjs";
import { redisGet, redisSet, redisDel } from "./redis";

export const MAX_LOGIN_ATTEMPTS = 5;
export const LOCKOUT_SECONDS = 900;

export async function authorizeCredentials(
  credentials: Partial<Record<"email" | "password", unknown>> | null | undefined
) {
  if (!credentials?.email || !credentials?.password) return null;

  const email = (credentials.email as string).trim().toLowerCase();
  const rateLimitKey = `rate_limit:login:${email}`;

  // 1. Check the rate-limit state in Redis
  const attemptsStr = await redisGet(rateLimitKey);
  const attempts = attemptsStr ? parseInt(attemptsStr, 10) : 0;
  if (attempts >= MAX_LOGIN_ATTEMPTS) {
    throw new Error("RATE_LIMIT_EXCEEDED");
  }

  // 2. Look up the user in the database
  const user = await prisma.users.findFirst({
    where: {
      OR: [
        { email: email },
        { email: credentials.email as string }
      ]
    }
  });

  if (!user || !user.password) {
    const nextAttempts = attempts + 1;
    await redisSet(rateLimitKey, String(nextAttempts), LOCKOUT_SECONDS);
    return null;
  }

  // 3. Verify the password
  const isValid = await bcrypt.compare(
    credentials.password as string,
    user.password
  );

  if (!isValid) {
    const nextAttempts = attempts + 1;
    await redisSet(rateLimitKey, String(nextAttempts), LOCKOUT_SECONDS);
    return null;
  }

  // 4. Login succeeded -> clear the failure counter
  await redisDel(rateLimitKey);

  return user;
}

export const { handlers, auth: readAuthSession, signIn, signOut } = NextAuth({
  ...authConfig,
  adapter: PrismaAdapter(prisma as any),
  session: {
    strategy: "jwt",
  },
  providers: [
    ...authConfig.providers, // Maintain google
    Credentials({
      name: "Log in with email",
      credentials: {
        email: { label: "Email", type: "email" },
        password: { label: "Password", type: "password" }
      },
      authorize: authorizeCredentials,
    })
  ],
  callbacks: {
    ...authConfig.callbacks,
    async session({ session, token }) {
      if (session.user && token) {
        // Since we use JWT strategy, session.user is populated by jwt callback
        (session.user as any).id = token.id as string;
        (session.user as any).role = token.role as string;
        (session.user as any).status = token.status as string;
        (session.user as any).isAdmin = !!token.isAdmin;
        (session.user as any).isOrganization = !!token.isOrganization;
      }
      return session;
    },
    async jwt({ token, user, trigger, session }) {
      if (user) {
        token.id = user.id;
        token.role = (user as any).role;
        token.status = (user as any).status;
        token.isAdmin = (user as any).isAdmin;
        token.isOrganization = (user as any).isOrganization;
      }
      // SEC-01: Never trust session.role / session.isAdmin sent from the client.
      // When trigger === "update", read the database to verify the real permissions.
      if (trigger === "update") {
        const userId = (token.sub as string) || (token.id as string);
        if (userId) {
          const dbUser = await prisma.users.findUnique({
            where: { id: userId },
            select: { role: true, status: true, isOrganization: true, isAdmin: true },
          });
          if (dbUser) {
            token.role = dbUser.role;
            token.status = dbUser.status;
            token.isOrganization = dbUser.isOrganization;
            token.isAdmin = dbUser.isAdmin;
          }
        }
      }
      return token;
    }
  },
});

function hostIsLocal(value: string) {
  const host = value.split(",")[0]?.trim().split(":")[0]?.toLowerCase() || "";
  return !host || host === "localhost" || host === "127.0.0.1" || host === "::1";
}

/** Production still sets NEXTAUTH_URL=http://localhost:3000. The login cookie is the Secure one,
 *  but auth() looks for the non-Secure cookie, misses the session, and /dashboard is blocked. */
async function withoutLocalAuthUrl<T>(run: () => Promise<T>): Promise<T> {
  const configured = process.env.AUTH_URL || process.env.NEXTAUTH_URL || "";
  if (!configured) return run();
  let configuredHost = "";
  try {
    configuredHost = new URL(configured).hostname;
  } catch {
    return run();
  }
  if (!hostIsLocal(configuredHost)) return run();

  let requestHost = "";
  try {
    const incoming = await headers();
    requestHost = incoming.get("x-forwarded-host") || incoming.get("host") || "";
  } catch {
    return run();
  }
  if (hostIsLocal(requestHost)) return run();

  const savedAuth = process.env.AUTH_URL;
  const savedNext = process.env.NEXTAUTH_URL;
  delete process.env.AUTH_URL;
  delete process.env.NEXTAUTH_URL;
  try {
    return await run();
  } finally {
    if (savedAuth === undefined) delete process.env.AUTH_URL;
    else process.env.AUTH_URL = savedAuth;
    if (savedNext === undefined) delete process.env.NEXTAUTH_URL;
    else process.env.NEXTAUTH_URL = savedNext;
  }
}

export const auth: typeof readAuthSession = ((...args: any[]) =>
  withoutLocalAuthUrl(() => (readAuthSession as any)(...args))) as typeof readAuthSession;

export const getUser = async () => {
  const session = await auth();
  if (!session?.user) return null;
  return session.user as any;
};
