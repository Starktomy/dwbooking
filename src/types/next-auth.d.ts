// NextAuth v4 type augmentation.
// Augments Session.user and JWT with our custom fields.

import type { Role } from "@/lib/roles";
import "next-auth";
import "next-auth/jwt";

declare module "next-auth" {
  interface Session {
    user: {
      id: string;
      employeeId: string;
      name: string;
      role: Role;
      branchId: string | null;
    };
  }

  interface User {
    id: string;
    employeeId: string;
    name: string;
    role: Role;
    branchId: string | null;
  }
}

declare module "next-auth/jwt" {
  interface JWT {
    id: string;
    employeeId: string;
    role: Role;
    branchId: string | null;
  }
}
