const MONTHS_SHORT = [
  "JAN", "FEB", "MAR", "APR", "MAY", "JUN",
  "JUL", "AUG", "SEP", "OCT", "NOV", "DEC",
];

const MONTHS_LONG = [
  "January", "February", "March", "April", "May", "June",
  "July", "August", "September", "October", "November", "December",
];

function pad2(n: number): string {
  return String(n).padStart(2, "0");
}

function parseSafeDate(dateString?: string | null): Date | null {
  if (!dateString) return null;
  const normalized = dateString.includes("T") ? dateString : dateString.replace(" ", "T");
  const parsed = new Date(normalized);
  return Number.isNaN(parsed.getTime()) ? null : parsed;
}

/**
 * Deterministic, hydration-safe date + time string (e.g., "Oct 30, 2026 · 18:00").
 */
export function formatDate(dateString?: string | null): string {
  const d = parseSafeDate(dateString);
  if (!d) return "TBA";
  return `${MONTHS_LONG[d.getMonth()]} ${d.getDate()}, ${d.getFullYear()} · ${pad2(d.getHours())}:${pad2(d.getMinutes())}`;
}

export function formatShortDate(dateString?: string | null): string {
  const d = parseSafeDate(dateString);
  if (!d) return "TBA";
  return `${MONTHS_SHORT[d.getMonth()]} ${pad2(d.getDate())}, ${d.getFullYear()}`;
}

export function formatTime(dateString?: string | null): string {
  const d = parseSafeDate(dateString);
  if (!d) return "--:--";
  return `${pad2(d.getHours())}:${pad2(d.getMinutes())}`;
}

export function formatDateStamp(dateString?: string | null): {
  month: string;
  day: string;
  year: string;
  time: string;
} {
  const d = parseSafeDate(dateString);
  if (!d) {
    return { month: "TBA", day: "--", year: "----", time: "--:--" };
  }
  return {
    month: MONTHS_SHORT[d.getMonth()],
    day: pad2(d.getDate()),
    year: String(d.getFullYear()),
    time: `${pad2(d.getHours())}:${pad2(d.getMinutes())}`,
  };
}

export function formatCurrency(amount?: number | null): string {
  if (amount === null || amount === undefined || Number.isNaN(amount)) {
    return "₾0.00";
  }
  return `₾${Number(amount).toFixed(2)}`;
}

export function extractOrderNumber(
  ticketNumber: string,
  explicitOrderNumber?: string | null
): string | null {
  if (explicitOrderNumber) return explicitOrderNumber;
  const match = ticketNumber.match(/^TKT-(ORD-[A-Z0-9]+)-/);
  return match ? match[1] : null;
}

export function inputDateTimeToApiLocalDateTime(inputValue: string): string {
  return inputValue.replace("T", " ");
}

export function apiDateTimeToInputDateTime(apiValue?: string): string {
  if (!apiValue) return "";
  const normalized = apiValue.replace(" ", "T");
  if (normalized.length >= 16) {
    return normalized.slice(0, 16);
  }
  return normalized;
}
