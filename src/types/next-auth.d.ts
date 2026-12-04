import type { DefaultSession } from "@auth/core/types";

declare module "@auth/core/types" {
  interface Session {
    user: {
      id: string;
      role?: string | null;
      status?: string | null;
      isAdmin?: boolean | null;
      isOrganization?: boolean | null;
    } & DefaultSession["user"];
  }

  interface User {
    id?: string;
    role?: string | null;
    status?: string | null;
    isAdmin?: boolean | null;
    isOrganization?: boolean | null;
  }
}

declare module "next-auth" {
  interface Session {
    user: {
      id: string;
      role?: string | null;
      status?: string | null;
      isAdmin?: boolean | null;
      isOrganization?: boolean | null;
    } & DefaultSession["user"];
  }

  interface User {
    id?: string;
    role?: string | null;
    status?: string | null;
    isAdmin?: boolean | null;
    isOrganization?: boolean | null;
  }
}

declare module "next-auth/jwt" {
  interface JWT {
    id?: string;
    role?: string | null;
    status?: string | null;
    isAdmin?: boolean | null;
    isOrganization?: boolean | null;
  }
}

declare module "@auth/core/jwt" {
  interface JWT {
    id?: string;
    role?: string | null;
    status?: string | null;
    isAdmin?: boolean | null;
    isOrganization?: boolean | null;
  }
}
