import { getServerSession } from "next-auth";
import { redirect } from "next/navigation";
import Link from "next/link";
import { authOptions } from "@/lib/auth";
import { SignOutButton } from "@/components/SignOutButton";

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const session = await getServerSession(authOptions);
  if (!session) redirect("/login?callbackUrl=/admin");
  if (session.user.role !== "ADMIN") redirect("/");

  return (
    <div className="min-h-screen">
      <header className="flex items-center justify-between border-b bg-white px-6 py-3">
        <div className="flex items-center gap-6">
          <h1 className="text-lg font-semibold">网点预约系统 · 管理后台</h1>
          <nav className="flex gap-4 text-sm text-gray-600">
            <Link href="/admin/users" className="hover:underline">用户管理</Link>
            <Link href="/admin/branches" className="hover:underline">网点管理</Link>
            <Link href="/admin/appointments" className="hover:underline">所有预约</Link>
            <Link href="/admin/logs" className="hover:underline">审计日志</Link>
          </nav>
        </div>
        <div className="flex items-center gap-3 text-sm">
          <span className="text-gray-500">
            {session.user.name} · {session.user.employeeId}
          </span>
          <SignOutButton />
        </div>
      </header>
      <main>{children}</main>
    </div>
  );
}
