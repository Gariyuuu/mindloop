"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "@/lib/utils";
import { STUDY_MODE_NAV } from "@/components/layout/nav-items";

export function SetModeTabs({ setId }: { setId: string }) {
  const pathname = usePathname();
  const base = `/sets/${setId}`;

  return (
    <div className="scrollbar-none -mx-6 flex gap-1 overflow-x-auto border-b border-border px-6">
      {STUDY_MODE_NAV.map((item) => {
        const href = `${base}${item.href}`;
        const active = pathname === href;
        return (
          <Link
            key={item.label}
            href={href}
            className={cn(
              "shrink-0 border-b-2 border-transparent px-3 py-2.5 text-sm font-medium text-muted-foreground transition-colors hover:text-foreground",
              active && "border-primary text-foreground"
            )}
          >
            {item.label}
          </Link>
        );
      })}
    </div>
  );
}
