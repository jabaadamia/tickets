"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  Ticket,
  Receipt,
  CalendarPlus,
  QrCode,
  Menu,
  X,
  LogOut,
  User as UserIcon,
  Compass,
} from "lucide-react";
import { toast } from "sonner";
import { useAuth } from "@/context/AuthContext";
import { logout as logoutRequest } from "@/lib/api/auth";
import { buttonClasses, Button } from "@/components/ui/Button";
import { Badge } from "@/components/ui/Badge";

export default function Navbar() {
  const { isAuthInitialized, isLoggedIn, isOrganizer, username, logout } = useAuth();
  const pathname = usePathname();
  const router = useRouter();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [isLoggingOut, setIsLoggingOut] = useState(false);

  const isActive = (href: string) => {
    if (href === "/") return pathname === "/";
    return pathname === href || pathname.startsWith(`${href}/`);
  };

  const handleLogout = async () => {
    setIsLoggingOut(true);
    try {
      await logoutRequest();
    } catch {
      // Clear local session even if server cookie was already absent
    } finally {
      logout();
      setMobileOpen(false);
      setIsLoggingOut(false);
      toast.success("Signed out");
      router.push("/");
    }
  };

  const navLinkClass = (href: string) =>
    [
      "inline-flex items-center gap-1.5 px-2.5 py-1.5 text-sm font-medium rounded-[var(--radius)] transition-colors duration-150 whitespace-nowrap",
      isActive(href)
        ? "bg-accent text-foreground border border-foreground font-semibold"
        : "text-foreground/85 hover:text-foreground hover:bg-muted/50 border border-transparent",
    ].join(" ");

  return (
    <header className="sticky top-0 z-30 bg-card/95 backdrop-blur-xs border-b border-border">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-4">
        {/* Brand stub */}
        <Link
          href="/"
          onClick={() => setMobileOpen(false)}
          className="inline-flex items-center gap-2.5 group shrink-0"
        >
          <span className="flex h-9 w-9 items-center justify-center rounded-[var(--radius)] bg-card-dark text-card border border-foreground shadow-[2px_2px_0_var(--primary)] transition-transform duration-150 group-hover:-translate-y-[1px]">
            <Ticket className="h-4 w-4 text-accent" aria-hidden="true" />
          </span>
          <div className="flex flex-col leading-none">
            <span className="font-bold text-lg tracking-tight text-foreground">
              TICKETEBI
            </span>
            <span className="font-mono text-[10px] uppercase tracking-widest text-muted-foreground">
              LIVE PASS PRESS
            </span>
          </div>
        </Link>

        {/* Desktop navigation */}
        <nav aria-label="Primary" className="hidden md:flex items-center gap-1.5">
          <Link href="/" className={navLinkClass("/")}>
            <Compass className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Explore</span>
          </Link>

          {isAuthInitialized && isLoggedIn && (
            <>
              <Link href="/orders" className={navLinkClass("/orders")}>
                <Receipt className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Orders</span>
              </Link>
              <Link href="/tickets" className={navLinkClass("/tickets")}>
                <Ticket className="h-3.5 w-3.5" aria-hidden="true" />
                <span>My Tickets</span>
              </Link>
              {isOrganizer && (
                <>
                  <span className="h-4 w-px bg-border mx-1" aria-hidden="true" />
                  <Link
                    href="/organizer/events"
                    className={navLinkClass("/organizer/events")}
                  >
                    <CalendarPlus className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Studio</span>
                  </Link>
                  <Link
                    href="/organizer/check-in"
                    className={navLinkClass("/organizer/check-in")}
                  >
                    <QrCode className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Check-In</span>
                  </Link>
                </>
              )}
            </>
          )}
        </nav>

        {/* Desktop right auth controls */}
        <div className="hidden md:flex items-center gap-2.5 shrink-0">
          {!isAuthInitialized ? (
            <div className="h-9 w-36 rounded-[var(--radius)] bg-muted/60 animate-pulse" />
          ) : isLoggedIn ? (
            <>
              <Link
                href="/profile"
                className="inline-flex items-center gap-2 px-3 py-1.5 rounded-[var(--radius)] border border-border bg-popover hover:border-foreground transition-colors text-xs"
              >
                <UserIcon className="h-3.5 w-3.5 text-muted-foreground" aria-hidden="true" />
                <span className="font-mono font-medium max-w-[120px] truncate">
                  {username ?? "account"}
                </span>
                {isOrganizer && <Badge variant="secondary">ORG</Badge>}
              </Link>
              <Button
                variant="outline"
                size="sm"
                onClick={handleLogout}
                isLoading={isLoggingOut}
                aria-label="Sign out"
              >
                <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Sign out</span>
              </Button>
            </>
          ) : (
            <>
              <Link
                href="/auth/login"
                className={buttonClasses({ variant: "outline", size: "sm" })}
              >
                Sign in
              </Link>
              <Link
                href="/auth/register"
                className={buttonClasses({ variant: "primary", size: "sm" })}
              >
                Get Started
              </Link>
            </>
          )}
        </div>

        {/* Mobile menu trigger */}
        <button
          type="button"
          onClick={() => setMobileOpen((prev) => !prev)}
          aria-expanded={mobileOpen}
          aria-controls="mobile-nav-drawer"
          aria-label={mobileOpen ? "Close navigation menu" : "Open navigation menu"}
          className="md:hidden inline-flex items-center justify-center h-9 w-9 rounded-[var(--radius)] border border-border bg-popover text-foreground"
        >
          {mobileOpen ? (
            <X className="h-5 w-5" aria-hidden="true" />
          ) : (
            <Menu className="h-5 w-5" aria-hidden="true" />
          )}
        </button>
      </div>

      {/* Mobile drawer */}
      {mobileOpen && (
        <div
          id="mobile-nav-drawer"
          className="md:hidden border-t border-dashed border-border bg-card px-4 py-4 space-y-3"
        >
          <div className="flex flex-col gap-1.5">
            <Link
              href="/"
              onClick={() => setMobileOpen(false)}
              className={navLinkClass("/")}
            >
              <Compass className="h-4 w-4" aria-hidden="true" />
              <span>Explore Events</span>
            </Link>

            {isAuthInitialized && isLoggedIn && (
              <>
                <Link
                  href="/orders"
                  onClick={() => setMobileOpen(false)}
                  className={navLinkClass("/orders")}
                >
                  <Receipt className="h-4 w-4" aria-hidden="true" />
                  <span>My Orders</span>
                </Link>
                <Link
                  href="/tickets"
                  onClick={() => setMobileOpen(false)}
                  className={navLinkClass("/tickets")}
                >
                  <Ticket className="h-4 w-4" aria-hidden="true" />
                  <span>My Tickets</span>
                </Link>
                <Link
                  href="/profile"
                  onClick={() => setMobileOpen(false)}
                  className={navLinkClass("/profile")}
                >
                  <UserIcon className="h-4 w-4" aria-hidden="true" />
                  <span>Profile ({username ?? "account"})</span>
                </Link>
                {isOrganizer && (
                  <>
                    <div className="border-t border-dashed border-border my-1" />
                    <p className="font-mono text-[10px] uppercase tracking-widest text-muted-foreground px-2.5 pt-1">
                      Organizer Tools
                    </p>
                    <Link
                      href="/organizer/events"
                      onClick={() => setMobileOpen(false)}
                      className={navLinkClass("/organizer/events")}
                    >
                      <CalendarPlus className="h-4 w-4" aria-hidden="true" />
                      <span>Organizer Studio</span>
                    </Link>
                    <Link
                      href="/organizer/check-in"
                      onClick={() => setMobileOpen(false)}
                      className={navLinkClass("/organizer/check-in")}
                    >
                      <QrCode className="h-4 w-4" aria-hidden="true" />
                      <span>QR Check-In</span>
                    </Link>
                  </>
                )}
              </>
            )}
          </div>

          <div className="pt-3 border-t border-dashed border-border flex flex-col gap-2">
            {!isAuthInitialized ? null : isLoggedIn ? (
              <Button
                variant="outline"
                fullWidth
                onClick={handleLogout}
                isLoading={isLoggingOut}
              >
                <LogOut className="h-4 w-4" aria-hidden="true" />
                <span>Sign out</span>
              </Button>
            ) : (
              <div className="grid grid-cols-2 gap-2">
                <Link
                  href="/auth/login"
                  onClick={() => setMobileOpen(false)}
                  className={buttonClasses({ variant: "outline", fullWidth: true })}
                >
                  Sign in
                </Link>
                <Link
                  href="/auth/register"
                  onClick={() => setMobileOpen(false)}
                  className={buttonClasses({ variant: "primary", fullWidth: true })}
                >
                  Get Started
                </Link>
              </div>
            )}
          </div>
        </div>
      )}
    </header>
  );
}
