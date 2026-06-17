"use client";

import { signOut } from "next-auth/react";

export function SignOutButton({ className }: { className?: string }) {
  return (
    <button
      onClick={() => signOut({ callbackUrl: "/login" })}
      className={className ?? "rounded-md border px-3 py-1 text-sm hover:bg-gray-100"}
    >
      退出登录
    </button>
  );
}
