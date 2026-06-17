import { getServerSession } from "next-auth";
import { redirect } from "next/navigation";
import { authOptions } from "@/lib/auth";
import { SignOutButton } from "@/components/SignOutButton";

export default async function CounterLayout({ children }: { children: React.ReactNode }) {
  const session = await getServerSession(authOptions);
  if (!session) redirect("/login?callbackUrl=/counter");
  if (session.user.role !== "COUNTER" && session.user.role !== "ADMIN") redirect("/");

  return (
    <div className="min-h-screen">
      <header className="flex items-center justify-between border-b bg-white px-6 py-3">
        <div className="flex items-center gap-6">
          <h1 className="text-lg font-semibold">网点预约系统 · 柜台</h1>
          <nav className="flex gap-4 text-sm text-gray-600">
            <span>设置不可预约日 (Step 4)</span>
            <span>查看所有预约 (Step 7)</span>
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
