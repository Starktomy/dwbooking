"use client";

import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useEffect } from "react";

type Branch = { id: string; name: string };

export function BranchTabs({ branches, activeId }: { branches: Branch[]; activeId?: string }) {
  const router = useRouter();
  const pathname = usePathname();
  const search = useSearchParams();
  const current = activeId ?? search.get("branch") ?? branches[0]?.id ?? "";

  // Sync the URL whenever the active tab changes so the choice is bookmarkable.
  useEffect(() => {
    if (!current) return;
    const sp = new URLSearchParams(search.toString());
    if (sp.get("branch") === current) return;
    sp.set("branch", current);
    router.replace(`${pathname}?${sp.toString()}`, { scroll: false });
  }, [current, pathname, router, search]);

  return (
    <div className="flex flex-wrap gap-1 border-b bg-white px-4">
      {branches.map((b) => {
        const isActive = b.id === current;
        return (
          <Link
            key={b.id}
            href={`?branch=${b.id}`}
            className={`-mb-px rounded-t-md border border-b-0 px-4 py-2 text-sm ${
              isActive ? "border-blue-300 bg-blue-50 font-medium text-blue-700" : "border-transparent text-gray-600 hover:bg-gray-50"
            }`}
          >
            {b.name}
          </Link>
        );
      })}
    </div>
  );
}
