// Role constants and helpers. SQLite stores role as String; this is the TS-side type guard.

export const ROLES = ["ADMIN", "COUNTER", "ACCOUNT_MANAGER"] as const;
export type Role = (typeof ROLES)[number];

export function isRole(value: unknown): value is Role {
  return typeof value === "string" && (ROLES as readonly string[]).includes(value);
}

export const ROLE_LABEL: Record<Role, string> = {
  ADMIN: "管理员",
  COUNTER: "柜台",
  ACCOUNT_MANAGER: "客户经理",
};

export const ROLE_HOME: Record<Role, string> = {
  ADMIN: "/admin",
  COUNTER: "/counter",
  ACCOUNT_MANAGER: "/app",
};
