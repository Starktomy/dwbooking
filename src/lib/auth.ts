// NextAuth v4 configuration. Used by:
//   - src/app/api/auth/[...nextauth]/route.ts (re-exports as GET/POST handlers)
//   - src/middleware.ts (reads JWT via withAuth)
//   - Server components / actions (call getServerSession(authOptions))
//
// We use the credentials provider with bcryptjs password verification against User.passwordHash.

import type { NextAuthOptions } from "next-auth";
import CredentialsProvider from "next-auth/providers/credentials";
import bcrypt from "bcryptjs";

import { prisma } from "@/lib/db";
import { isRole, ROLE_HOME, type Role } from "@/lib/roles";

export const authOptions: NextAuthOptions = {
  session: { strategy: "jwt", maxAge: 30 * 24 * 60 * 60 }, // 30 days
  pages: {
    signIn: "/login",
  },
  providers: [
    CredentialsProvider({
      name: "Credentials",
      credentials: {
        employeeId: { label: "工号", type: "text" },
        password: { label: "密码", type: "password" },
      },
      async authorize(credentials) {
        if (!credentials?.employeeId || !credentials?.password) return null;
        const user = await prisma.user.findUnique({
          where: { employeeId: credentials.employeeId },
        });
        if (!user) return null;
        const ok = await bcrypt.compare(credentials.password, user.passwordHash);
        if (!ok) return null;
        if (!isRole(user.role)) return null; // defensive
        return {
          id: user.id,
          employeeId: user.employeeId,
          name: user.name,
          role: user.role,
          branchId: user.branchId,
        };
      },
    }),
  ],
  callbacks: {
    async jwt({ token, user }) {
      // On initial sign-in `user` is the object returned by `authorize`.
      if (user) {
        token.id = user.id;
        token.employeeId = user.employeeId;
        token.role = user.role;
        token.branchId = user.branchId;
      }
      return token;
    },
    async session({ session, token }) {
      session.user = {
        id: token.id,
        employeeId: token.employeeId,
        name: token.name ?? "",
        role: token.role,
        branchId: token.branchId,
      };
      return session;
    },
  },
};

export function homeForRole(role: Role): string {
  return ROLE_HOME[role];
}
