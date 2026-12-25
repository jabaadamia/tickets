import Link from "next/link";
import { Ticket } from "lucide-react";

export default function Footer() {
  return (
    <footer className="mt-20 border-t border-border bg-card">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-8">
          <div className="md:col-span-2 space-y-3">
            <Link href="/" className="inline-flex items-center gap-2.5">
              <span className="flex h-8 w-8 items-center justify-center rounded-[var(--radius)] bg-card-dark text-card">
                <Ticket className="h-4 w-4" aria-hidden="true" />
              </span>
              <span className="font-bold text-base tracking-tight">Ticketebi</span>
            </Link>
            <p className="text-sm text-muted-foreground max-w-sm leading-relaxed">
              Live concerts, festivals, theater, sports, and cultural events across
              Georgia. Instant digital QR tickets and seamless venue entry.
            </p>
          </div>

          <div className="space-y-3">
            <h3 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
              Explore
            </h3>
            <ul className="space-y-2 text-sm text-foreground/85">
              <li>
                <Link href="/" className="hover:text-primary transition-colors">
                  Upcoming Events
                </Link>
              </li>
              <li>
                <Link href="/tickets" className="hover:text-primary transition-colors">
                  My Tickets
                </Link>
              </li>
              <li>
                <Link href="/orders" className="hover:text-primary transition-colors">
                  Order History
                </Link>
              </li>
            </ul>
          </div>

          <div className="space-y-3">
            <h3 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
              For Organizers
            </h3>
            <ul className="space-y-2 text-sm text-foreground/85">
              <li>
                <Link
                  href="/auth/register-organizer"
                  className="hover:text-primary transition-colors"
                >
                  Create an Organizer Account
                </Link>
              </li>
              <li>
                <Link
                  href="/organizer/events"
                  className="hover:text-primary transition-colors"
                >
                  Manage Events
                </Link>
              </li>
              <li>
                <Link
                  href="/organizer/check-in"
                  className="hover:text-primary transition-colors"
                >
                  Ticket Check-In
                </Link>
              </li>
            </ul>
          </div>
        </div>

        <div className="mt-10 pt-6 border-t border-border flex flex-col sm:flex-row items-start sm:items-center justify-between gap-2 text-xs text-muted-foreground">
          <span>© {new Date().getFullYear()} Ticketebi. All rights reserved.</span>
          <span className="font-mono">Verified QR Ticketing</span>
        </div>
      </div>
    </footer>
  );
}
