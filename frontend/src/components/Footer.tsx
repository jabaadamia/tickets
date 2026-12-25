import Link from "next/link";
import { Ticket } from "lucide-react";

export default function Footer() {
  return (
    <footer className="mt-16 border-t border-dashed border-border bg-card">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-8">
          <div className="md:col-span-2 space-y-3">
            <div className="inline-flex items-center gap-2.5">
              <span className="flex h-8 w-8 items-center justify-center rounded-[var(--radius)] bg-card-dark text-accent border border-foreground">
                <Ticket className="h-4 w-4" aria-hidden="true" />
              </span>
              <span className="font-bold text-base tracking-tight">TICKETEBI</span>
            </div>
            <p className="text-sm text-muted-foreground max-w-sm">
              Independent event ticketing with instant cryptographic QR passes,
              real-time seat reservations, and fast door check-in.
            </p>
            <p className="font-mono text-[11px] uppercase tracking-widest text-muted-foreground">
              PRINTED FRESH · EDITION 2026
            </p>
          </div>

          <div className="space-y-2.5">
            <h3 className="font-mono text-[11px] uppercase tracking-widest text-muted-foreground font-semibold">
              Discover
            </h3>
            <ul className="space-y-1.5 text-sm">
              <li>
                <Link href="/" className="hover:underline underline-offset-4">
                  All Events
                </Link>
              </li>
              <li>
                <Link href="/tickets" className="hover:underline underline-offset-4">
                  My Ticket Wallet
                </Link>
              </li>
              <li>
                <Link href="/orders" className="hover:underline underline-offset-4">
                  Order History
                </Link>
              </li>
            </ul>
          </div>

          <div className="space-y-2.5">
            <h3 className="font-mono text-[11px] uppercase tracking-widest text-muted-foreground font-semibold">
              Organizers
            </h3>
            <ul className="space-y-1.5 text-sm">
              <li>
                <Link
                  href="/auth/register-organizer"
                  className="hover:underline underline-offset-4"
                >
                  Host an Event
                </Link>
              </li>
              <li>
                <Link
                  href="/organizer/events"
                  className="hover:underline underline-offset-4"
                >
                  Organizer Studio
                </Link>
              </li>
              <li>
                <Link
                  href="/organizer/check-in"
                  className="hover:underline underline-offset-4"
                >
                  Door QR Check-In
                </Link>
              </li>
            </ul>
          </div>
        </div>

        <div className="mt-8 pt-6 border-t border-dashed border-border flex flex-col sm:flex-row items-start sm:items-center justify-between gap-2 font-mono text-[11px] text-muted-foreground">
          <span>© {new Date().getFullYear()} TICKETEBI. ALL RIGHTS RESERVED.</span>
          <span>SECURED WITH SIGNED QR TOKENS</span>
        </div>
      </div>
    </footer>
  );
}
