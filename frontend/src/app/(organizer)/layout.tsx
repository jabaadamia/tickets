"use client";

import React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { CalendarDays, PlusCircle, QrCode } from "lucide-react";
import { AuthGuard } from "@/components/ui/AuthGuard";

export default function OrganizerLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const pathname = usePathname();

  const navItems = [
    {
      href: "/organizer/events",
      label: "My Events",
      icon: CalendarDays,
      active:
        pathname === "/organizer/events" ||
        (pathname.startsWith("/organizer/events/") &&
          pathname !== "/organizer/events/new"),
    },
    {
      href: "/organizer/events/new",
      label: "Create Event",
      icon: PlusCircle,
      active: pathname === "/organizer/events/new",
    },
    {
      href: "/organizer/check-in",
      label: "QR Check-In",
      icon: QrCode,
      active: pathname.startsWith("/organizer/check-in"),
    },
  ];

  return (
    <AuthGuard requireOrganizer>
      <div className="border-b border-border bg-popover">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-3 flex flex-wrap items-center justify-between gap-3">
          <div>
            <p className="font-mono text-[11px] uppercase tracking-wider text-muted-foreground">
              Organizer Studio
            </p>
          </div>
          <nav aria-label="Organizer navigation" className="flex flex-wrap items-center gap-1.5">
            {navItems.map((item) => {
              const Icon = item.icon;
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-[var(--radius)] text-xs font-semibold transition-colors ${
                    item.active
                      ? "bg-card-dark text-card"
                      : "text-muted-foreground hover:text-foreground hover:bg-muted/70"
                  }`}
                >
                  <Icon className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>{item.label}</span>
                </Link>
              );
            })}
          </nav>
        </div>
      </div>
      {children}
    </AuthGuard>
  );
}
