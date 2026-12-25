"use client";

import React, { FormEvent, useCallback, useEffect, useRef, useState } from "react";
import {
  Camera,
  CameraOff,
  CheckCircle2,
  Keyboard,
  QrCode,
  Trash2,
  XCircle,
} from "lucide-react";
import { toast } from "sonner";
import { verifyAndCheckInTicket } from "@/lib/api/tickets";
import { getErrorMessage } from "@/lib/api/client";
import { Button } from "@/components/ui/Button";
import { Badge } from "@/components/ui/Badge";

interface ScanRecord {
  id: string;
  ok: boolean;
  message: string;
  tokenPreview: string;
  timestamp: string;
}

const SCANNER_ELEMENT_ID = "ticketebi-qr-reader";

function formatClock(date: Date): string {
  return `${String(date.getHours()).padStart(2, "0")}:${String(
    date.getMinutes()
  ).padStart(2, "0")}:${String(date.getSeconds()).padStart(2, "0")}`;
}

function maskToken(token: string): string {
  const clean = token.trim();
  if (clean.length <= 20) return clean;
  return `${clean.slice(0, 10)}…${clean.slice(-8)}`;
}

export default function OrganizerCheckInPage() {
  const [cameraActive, setCameraActive] = useState(false);
  const [cameraStarting, setCameraStarting] = useState(false);
  const [cameraError, setCameraError] = useState<string | null>(null);
  const [manualToken, setManualToken] = useState("");
  const [verifying, setVerifying] = useState(false);
  const [lastResult, setLastResult] = useState<ScanRecord | null>(null);
  const [history, setHistory] = useState<ScanRecord[]>([]);

  const scannerRef = useRef<{
    stop: () => Promise<void>;
    clear: () => void;
  } | null>(null);
  const lastScannedRef = useRef<{ token: string; at: number }>({
    token: "",
    at: 0,
  });
  const verifyingRef = useRef(false);

  const handleVerifyToken = useCallback(async (rawToken: string) => {
    const token = rawToken.trim();
    if (!token || verifyingRef.current) return;

    // Prevent rapid double-reads from camera holding steady on the same QR
    const now = Date.now();
    if (
      lastScannedRef.current.token === token &&
      now - lastScannedRef.current.at < 3000
    ) {
      return;
    }
    lastScannedRef.current = { token, at: now };
    verifyingRef.current = true;
    setVerifying(true);

    try {
      const res = await verifyAndCheckInTicket({ qrCode: token });
      const record: ScanRecord = {
        id: `${now}-${Math.random().toString(36).slice(2, 6)}`,
        ok: true,
        message: res.message || "Ticket checked in successfully",
        tokenPreview: maskToken(token),
        timestamp: formatClock(new Date()),
      };
      setLastResult(record);
      setHistory((prev) => [record, ...prev].slice(0, 30));
      toast.success("Admitted — ticket checked in");
    } catch (err) {
      const msg = getErrorMessage(err, "Invalid or already used ticket.");
      const record: ScanRecord = {
        id: `${now}-${Math.random().toString(36).slice(2, 6)}`,
        ok: false,
        message: msg,
        tokenPreview: maskToken(token),
        timestamp: formatClock(new Date()),
      };
      setLastResult(record);
      setHistory((prev) => [record, ...prev].slice(0, 30));
      toast.error(msg);
    } finally {
      verifyingRef.current = false;
      setVerifying(false);
    }
  }, []);

  const stopCamera = useCallback(async () => {
    const instance = scannerRef.current;
    scannerRef.current = null;
    if (instance) {
      try {
        await instance.stop();
      } catch {
        // Ignore if already stopped
      }
      try {
        instance.clear();
      } catch {
        // Ignore clear errors
      }
    }
    setCameraActive(false);
  }, []);

  const startCamera = useCallback(async () => {
    setCameraError(null);
    setCameraStarting(true);
    try {
      const { Html5Qrcode } = await import("html5-qrcode");
      await stopCamera();

      const scanner = new Html5Qrcode(SCANNER_ELEMENT_ID);
      scannerRef.current = scanner;

      await scanner.start(
        { facingMode: "environment" },
        { fps: 10, qrbox: { width: 240, height: 240 } },
        (decodedText) => {
          void handleVerifyToken(decodedText);
        },
        () => {
          // Ignore per-frame decode misses
        }
      );

      setCameraActive(true);
    } catch (err) {
      await stopCamera();
      setCameraError(
        getErrorMessage(
          err,
          "Could not start camera. Check browser camera permissions or use manual entry."
        )
      );
    } finally {
      setCameraStarting(false);
    }
  }, [handleVerifyToken, stopCamera]);

  useEffect(() => {
    return () => {
      void stopCamera();
    };
  }, [stopCamera]);

  const handleManualSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!manualToken.trim()) return;
    // Allow explicit manual retry immediately
    lastScannedRef.current = { token: "", at: 0 };
    await handleVerifyToken(manualToken);
    setManualToken("");
  };

  const admittedCount = history.filter((h) => h.ok).length;
  const rejectedCount = history.filter((h) => !h.ok).length;

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 py-8 space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight">
            Door QR Check-In
          </h1>
          <p className="text-sm text-muted-foreground mt-1">
            Scan attendee QR passes with your camera or paste a signed QR token to
            verify entry.
          </p>
        </div>

        <div className="flex items-center gap-3 font-mono text-xs tabular-nums">
          <Badge variant="secondary">Admitted: {admittedCount}</Badge>
          <Badge variant="destructive">Rejected: {rejectedCount}</Badge>
        </div>
      </div>

      {/* Latest Scan Banner */}
      {lastResult && (
        <div
          role="status"
          aria-live="polite"
          className={`rounded-[var(--radius-lg)] border p-5 flex items-start gap-4 ${
            lastResult.ok
              ? "bg-card-dark text-card border-card-dark"
              : "bg-destructive/10 text-foreground border-destructive"
          }`}
        >
          {lastResult.ok ? (
            <CheckCircle2
              className="h-7 w-7 text-accent shrink-0 mt-0.5"
              aria-hidden="true"
            />
          ) : (
            <XCircle
              className="h-7 w-7 text-destructive shrink-0 mt-0.5"
              aria-hidden="true"
            />
          )}
          <div className="min-w-0 flex-1">
            <p className="font-mono text-xs uppercase tracking-wider opacity-80">
              {lastResult.ok ? "VALID PASS · ADMITTED" : "ENTRY DENIED"} ·{" "}
              {lastResult.timestamp}
            </p>
            <p className="font-bold text-lg mt-0.5">{lastResult.message}</p>
            <p className="font-mono text-xs opacity-70 mt-1 truncate">
              Token: {lastResult.tokenPreview}
            </p>
          </div>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left: Camera Scanner */}
        <div className="lg:col-span-7 riso-card p-6 space-y-4">
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <Camera className="h-4 w-4 text-primary" aria-hidden="true" />
              <h2 className="text-base font-bold">Camera Scanner</h2>
            </div>

            {cameraActive ? (
              <Button variant="outline" size="sm" onClick={stopCamera}>
                <CameraOff className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Stop Camera</span>
              </Button>
            ) : (
              <Button
                variant="primary"
                size="sm"
                onClick={startCamera}
                isLoading={cameraStarting}
                loadingText="Starting..."
              >
                <Camera className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Start Camera</span>
              </Button>
            )}
          </div>

          {cameraError && (
            <div
              role="alert"
              className="p-3 rounded-[var(--radius)] border border-destructive/30 bg-destructive/5 text-xs font-medium text-destructive"
            >
              {cameraError}
            </div>
          )}

          <div className="relative rounded-[var(--radius)] border border-border bg-card-dark overflow-hidden min-h-[300px] flex items-center justify-center">
            <div id={SCANNER_ELEMENT_ID} className="w-full" />
            {!cameraActive && !cameraStarting && (
              <div className="absolute inset-0 flex flex-col items-center justify-center text-center p-6 text-card/75 gap-3">
                <div className="h-12 w-12 rounded-full bg-card/10 flex items-center justify-center">
                  <QrCode className="h-6 w-6 text-accent" aria-hidden="true" />
                </div>
                <div className="space-y-1 max-w-xs">
                  <p className="text-sm font-semibold text-card">
                    Camera is idle
                  </p>
                  <p className="text-xs text-card/70">
                    Click &ldquo;Start Camera&rdquo; to scan attendee passes live at
                    the entrance.
                  </p>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Right: Manual Entry + Recent Log */}
        <div className="lg:col-span-5 space-y-6">
          <form onSubmit={handleManualSubmit} className="riso-card p-6 space-y-4">
            <div className="flex items-center gap-2">
              <Keyboard className="h-4 w-4 text-secondary" aria-hidden="true" />
              <h2 className="text-base font-bold">Manual Token Check-In</h2>
            </div>
            <p className="text-xs text-muted-foreground">
              Paste a decoded QR token string to verify and check in without a camera.
            </p>
            <textarea
              rows={3}
              value={manualToken}
              onChange={(e) => setManualToken(e.target.value)}
              placeholder="Paste QR token..."
              aria-label="Ticket QR token"
              className="riso-slot w-full p-3 font-mono text-xs"
              required
            />
            <Button
              type="submit"
              variant="secondary"
              fullWidth
              isLoading={verifying}
              loadingText="Verifying..."
            >
              Verify &amp; Check In
            </Button>
          </form>

          {/* Session Scan Log */}
          <div className="riso-card overflow-hidden">
            <div className="px-5 py-3.5 bg-popover border-b border-border flex items-center justify-between">
              <h2 className="text-sm font-bold">Session Log ({history.length})</h2>
              {history.length > 0 && (
                <button
                  type="button"
                  onClick={() => {
                    setHistory([]);
                    setLastResult(null);
                  }}
                  className="inline-flex items-center gap-1 text-xs text-muted-foreground hover:text-foreground cursor-pointer"
                >
                  <Trash2 className="h-3 w-3" aria-hidden="true" />
                  <span>Clear</span>
                </button>
              )}
            </div>

            {history.length === 0 ? (
              <p className="p-5 text-xs text-muted-foreground text-center">
                No scans yet in this session.
              </p>
            ) : (
              <ul className="divide-y divide-border max-h-72 overflow-y-auto">
                {history.map((item) => (
                  <li
                    key={item.id}
                    className="px-5 py-3 flex items-start justify-between gap-3 text-xs"
                  >
                    <div className="min-w-0">
                      <p
                        className={`font-semibold ${
                          item.ok ? "text-foreground" : "text-destructive"
                        }`}
                      >
                        {item.message}
                      </p>
                      <p className="font-mono text-[11px] text-muted-foreground truncate mt-0.5">
                        {item.tokenPreview}
                      </p>
                    </div>
                    <span className="font-mono text-[11px] text-muted-foreground tabular-nums shrink-0">
                      {item.timestamp}
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
