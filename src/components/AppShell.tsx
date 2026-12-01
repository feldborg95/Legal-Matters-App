"use client";

import clsx from "clsx";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useState } from "react";
import { Anchor, BarChart3, Briefcase, LayoutDashboard, Menu, Search, Settings, Shield, X } from "lucide-react";
import { isAdmin, useStore } from "@/lib/store";
import { roleLabels } from "@/lib/format";
import { Avatar } from "./ui";

const nav = [
  { href: "/", label: "My dashboard", icon: LayoutDashboard },
  { href: "/matters", label: "Matters", icon: Briefcase },
  { href: "/commercial", label: "Commercial", icon: BarChart3 },
  { href: "/settings", label: "Settings", icon: Settings },
  { href: "/admin", label: "Admin", icon: Shield, adminOnly: true },
];

export function AppShell({ children }: { children: React.ReactNode }) {
  const { ready, state, currentUser, switchUser } = useStore();
  const pathname = usePathname();
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [q, setQ] = useState("");

  if (!ready) {
    return (
      <div className="flex h-screen items-center justify-center text-sm text-muted">
        <Anchor className="mr-2 animate-pulse" size={18} /> Loading workspace…
      </div>
    );
  }

  const links = nav.filter((n) => !n.adminOnly || isAdmin(currentUser));

  return (
    <div className="flex min-h-screen">
      {/* Sidebar */}
      <aside
        className={clsx(
          "fixed inset-y-0 left-0 z-40 flex w-64 flex-col border-r border-line bg-surface transition-transform lg:sticky lg:top-0 lg:h-screen lg:translate-x-0",
          open ? "translate-x-0" : "-translate-x-full",
        )}
      >
        <div className="flex h-16 items-center gap-2 border-b border-line px-5">
          <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-accent text-accent-ink">
            <Anchor size={18} />
          </span>
          <div className="leading-tight">
            <div className="text-sm font-semibold">Legal Matters</div>
            <div className="text-xs text-muted">Shipping disputes & claims</div>
          </div>
          <button className="ml-auto lg:hidden" onClick={() => setOpen(false)} aria-label="Close menu">
            <X size={18} />
          </button>
        </div>
        <nav className="flex-1 space-y-1 p-3">
          {links.map(({ href, label, icon: Icon }) => {
            const active = href === "/" ? pathname === "/" : pathname.startsWith(href);
            return (
              <Link
                key={href}
                href={href}
                onClick={() => setOpen(false)}
                className={clsx(
                  "flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition",
                  active ? "bg-accent-soft text-accent" : "text-muted hover:bg-surface-2 hover:text-ink",
                )}
              >
                <Icon size={18} />
                {label}
              </Link>
            );
          })}
        </nav>
        <div className="border-t border-line p-4">
          <label className="mb-1 block text-xs font-medium text-muted">Signed in as (demo)</label>
          <div className="flex items-center gap-2">
            <Avatar initials={currentUser.initials} />
            <select
              className="w-full rounded-md border border-line bg-surface px-2 py-1.5 text-sm"
              value={currentUser.id}
              onChange={(e) => {
                switchUser(e.target.value);
                router.push("/");
              }}
            >
              {state.users.filter((u) => u.active).map((u) => (
                <option key={u.id} value={u.id}>
                  {u.name} – {roleLabels[u.role]}
                </option>
              ))}
            </select>
          </div>
        </div>
      </aside>
      {open && <div className="fixed inset-0 z-30 bg-black/30 lg:hidden" onClick={() => setOpen(false)} />}

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-20 flex h-16 items-center gap-3 border-b border-line bg-surface/90 px-4 backdrop-blur lg:px-8">
          <button className="lg:hidden" onClick={() => setOpen(true)} aria-label="Open menu">
            <Menu size={20} />
          </button>
          <form
            className="relative max-w-md flex-1"
            onSubmit={(e) => {
              e.preventDefault();
              router.push(`/matters?q=${encodeURIComponent(q)}&scope=all`);
            }}
          >
            <Search size={16} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-muted" />
            <input
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder="Search matters, vessels, counterparties…"
              className="w-full rounded-lg border border-line bg-surface-2 py-2 pl-9 pr-3 text-sm outline-none focus:border-accent"
            />
          </form>
          <div className="ml-auto hidden items-center gap-3 sm:flex">
            <div className="text-right leading-tight">
              <div className="text-sm font-medium">{currentUser.name}</div>
              <div className="text-xs text-muted">{currentUser.title}</div>
            </div>
            <Avatar initials={currentUser.initials} size={34} />
          </div>
        </header>
        <main className="mx-auto w-full max-w-[1600px] flex-1 p-4 lg:p-8">{children}</main>
      </div>
    </div>
  );
}
