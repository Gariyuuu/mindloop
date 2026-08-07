"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useTheme } from "next-themes";
import { useClerk } from "@clerk/nextjs";
import { LogoWordmark } from "@/components/brand/logo-mark";
import { PRIMARY_NAV } from "./nav-items";
import { cn } from "@/lib/utils";
import { Plus, Sun, Moon, Monitor, LogOut, Check } from "lucide-react";
import { Button } from "@/components/ui/button";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { useColorTheme, COLOR_THEMES } from "@/components/color-theme-provider";

const THEME_OPTIONS = [
  { value: "light", label: "Light", icon: Sun },
  { value: "dark", label: "Dark", icon: Moon },
  { value: "system", label: "System", icon: Monitor },
] as const;

export function Sidebar() {
  const pathname = usePathname();
  const router = useRouter();
  const { theme, setTheme } = useTheme();
  const { colorTheme, setColorTheme } = useColorTheme();
  const { signOut } = useClerk();
  const activeColorTheme = COLOR_THEMES.find((t) => t.value === colorTheme) ?? COLOR_THEMES[0];

  return (
    <aside className="hidden w-60 shrink-0 flex-col border-r border-sidebar-border bg-sidebar px-3 py-4 md:flex">
      <Link href="/home" prefetch={false} className="mb-6 px-2">
        <LogoWordmark />
      </Link>

      <Button asChild className="mb-4 justify-start gap-2 rounded-xl" size="sm">
        <Link href="/new" prefetch={false}>
          <Plus className="size-4" />
          Create Study Set
        </Link>
      </Button>

      <nav className="flex flex-col gap-1">
        {PRIMARY_NAV.map((item) => {
          const active = pathname === item.href || (item.href !== "/home" && pathname.startsWith(item.href));
          return (
            <Link
              key={item.href}
              href={item.href}
              prefetch={false}
              className={cn(
                "flex items-center gap-3 rounded-xl px-3 py-2 text-sm font-medium text-sidebar-foreground/80 transition-colors hover:bg-sidebar-accent hover:text-sidebar-accent-foreground",
                active && "bg-sidebar-accent text-sidebar-accent-foreground"
              )}
            >
              <item.icon className="size-4" />
              {item.label}
            </Link>
          );
        })}
      </nav>

      <div className="mt-auto space-y-3 px-2 pt-4">
        <div className="flex items-center gap-1 rounded-xl border border-sidebar-border p-1">
          {THEME_OPTIONS.map((opt) => {
            const active = (theme ?? "system") === opt.value;
            return (
              <button
                key={opt.value}
                onClick={() => setTheme(opt.value)}
                title={opt.label}
                aria-label={`${opt.label} theme`}
                className={cn(
                  "flex flex-1 items-center justify-center rounded-lg py-1.5 text-sidebar-foreground/70 transition-colors hover:bg-sidebar-accent hover:text-sidebar-accent-foreground",
                  active && "bg-sidebar-accent text-sidebar-accent-foreground"
                )}
              >
                <opt.icon className="size-4" />
              </button>
            );
          })}
        </div>

        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <button className="flex w-full items-center gap-3 rounded-xl px-3 py-2 text-sm font-medium text-sidebar-foreground/80 transition-colors hover:bg-sidebar-accent hover:text-sidebar-accent-foreground">
              <span
                className="size-4 shrink-0 rounded-full border border-sidebar-border"
                style={{ background: activeColorTheme.swatch[0] }}
              />
              {activeColorTheme.label}
            </button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="start" side="top" className="max-h-72 w-44 overflow-y-auto">
            {COLOR_THEMES.map((t) => (
              <DropdownMenuItem key={t.value} onClick={() => setColorTheme(t.value)} className="gap-2">
                <span className="size-3.5 shrink-0 rounded-full border border-border" style={{ background: t.swatch[0] }} />
                {t.label}
                {colorTheme === t.value && <Check className="ml-auto size-3.5" />}
              </DropdownMenuItem>
            ))}
          </DropdownMenuContent>
        </DropdownMenu>

        <button
          onClick={() => signOut(() => router.push("/"))}
          className="flex w-full items-center gap-3 rounded-xl px-3 py-2 text-sm font-medium text-sidebar-foreground/80 transition-colors hover:bg-sidebar-accent hover:text-sidebar-accent-foreground"
        >
          <LogOut className="size-4" />
          Log out
        </button>

        <p className="px-2 text-xs text-muted-foreground">⌘K to search</p>
      </div>
    </aside>
  );
}
