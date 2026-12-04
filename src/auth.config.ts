import type { NextAuthConfig } from "next-auth";
import Google from "next-auth/providers/google";

export const authConfig = {
  debug: process.env.NODE_ENV === "development", // Enable debug in development
  trustHost: true, // Trust the host header
  providers: [
    Google({
      clientId: process.env.GOOGLE_CLIENT_ID,
      clientSecret: process.env.GOOGLE_CLIENT_SECRET,
    }),
  ],
  callbacks: {},
  // Do not use callbacks.authorized here. The Auth.js middleware wrapper
  // rewrites the request origin from NEXTAUTH_URL (currently http://localhost:3000 in
  // production) before calling that callback, so every redirect would point at localhost.
  // Route protection lives in src/middleware.ts, which reads the real host from the header.
  pages: {
    signIn: "/auth/login",
  },
} satisfies NextAuthConfig;
