import { FormEvent, useCallback, useEffect, useRef, useState } from 'react';
import { Html5Qrcode } from 'html5-qrcode';
import {
  AlertTriangle,
  Camera,
  CameraOff,
  CheckCircle2,
  Clock,
  QrCode,
  RefreshCw,
  ShieldAlert,
} from 'lucide-react';
import { Badge } from '../../../components/ui/Badge';
import { Button } from '../../../components/ui/Button';
import { Card } from '../../../components/ui/Card';
import { Input } from '../../../components/ui/Input';
import { Select } from '../../../components/ui/Select';
import { useAuth } from '../../../context/auth-context';
import { useToast } from '../../../context/toast-context';
import { formatUtcDateTime } from '../../../lib/utils';
import { extractApiError } from '../../../services/api-client';
import {
  CheckInTicketResponseData,
  EventItem,
  VerifyTicketResponseData,
} from '../../../types/api.types';
import { fetchUpcomingEvents } from '../../events/api/events-api';
import { checkInTicketToken, verifyTicketToken } from '../../tickets/api/tickets-api';

type ScannerDisplayState =
  | { kind: 'VERIFY'; data: VerifyTicketResponseData }
  | { kind: 'SUCCESS'; data: CheckInTicketResponseData }
  | { kind: 'ERROR_OUTCOME'; code: string; message: string };

const SCANNER_ELEMENT_ID = 'admin-qr-reader';

export function TicketScannerPage() {
  const { hasPermission } = useAuth();
  const { showToast } = useToast();

  const [events, setEvents] = useState<EventItem[]>([]);
  const [selectedEventId, setSelectedEventId] = useState('');
  const [manualToken, setManualToken] = useState('');
  const [lastToken, setLastToken] = useState('');

  const [isScanning, setIsScanning] = useState(false);
  const [cameraError, setCameraError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [resultState, setResultState] = useState<ScannerDisplayState | null>(null);

  const scannerRef = useRef<Html5Qrcode | null>(null);
  const isBusyRef = useRef(false);

  const stopCamera = useCallback(async () => {
    const instance = scannerRef.current;
    scannerRef.current = null;
    if (instance) {
      try {
        if (instance.isScanning) {
          await instance.stop();
        }
        instance.clear();
      } catch {
        // Ignore cleanup errors on unmount
      }
    }
    setIsScanning(false);
  }, []);

  useEffect(() => {
    const controller = new AbortController();
    void (async () => {
      try {
        const res = await fetchUpcomingEvents(1, 50, controller.signal);
        setEvents(res.events);
        if (res.events.length > 0) {
          setSelectedEventId((prev) => prev || res.events[0].id);
        }
      } catch {
        // Handled cleanly if empty
      }
    })();

    return () => {
      controller.abort();
      void stopCamera();
    };
  }, [stopCamera]);

  const handleVerifyToken = useCallback(
    async (rawToken: string) => {
      const token = rawToken.trim();
      if (!token || !selectedEventId || isBusyRef.current) return;

      isBusyRef.current = true;
      setIsSubmitting(true);
      setLastToken(token);
      try {
        const data = await verifyTicketToken({ token, eventId: selectedEventId });
        setResultState({ kind: 'VERIFY', data });
      } catch (err) {
        const parsed = extractApiError(err);
        setResultState({
          kind: 'ERROR_OUTCOME',
          code: parsed.code,
          message: parsed.message,
        });
      } finally {
        isBusyRef.current = false;
        setIsSubmitting(false);
      }
    },
    [selectedEventId]
  );

  const handleStartScanning = async () => {
    if (!selectedEventId || isScanning) return;
    setCameraError(null);
    setResultState(null);

    try {
      const html5Qr = new Html5Qrcode(SCANNER_ELEMENT_ID);
      scannerRef.current = html5Qr;
      await html5Qr.start(
        { facingMode: 'environment' },
        { fps: 10, qrbox: { width: 220, height: 220 } },
        (decodedText) => {
          void stopCamera();
          void handleVerifyToken(decodedText);
        },
        () => {
          // Ignore per-frame decode misses
        }
      );
      setIsScanning(true);
    } catch (err) {
      scannerRef.current = null;
      setIsScanning(false);
      setCameraError(
        err instanceof Error
          ? err.message
          : 'Unable to access camera. Please allow camera permissions or use manual token entry.'
      );
    }
  };

  const handleManualSubmit = (e: FormEvent) => {
    e.preventDefault();
    void handleVerifyToken(manualToken);
  };

  const handleCheckIn = async () => {
    if (!lastToken || !selectedEventId || isBusyRef.current) return;
    isBusyRef.current = true;
    setIsSubmitting(true);
    try {
      const data = await checkInTicketToken({ token: lastToken, eventId: selectedEventId });
      setResultState({ kind: 'SUCCESS', data });
      showToast({
        title: 'Checked in',
        description: `Ticket ${data.ticket.ticketNumber} checked in.`,
        variant: 'success',
      });
    } catch (err) {
      const parsed = extractApiError(err);
      setResultState({
        kind: 'ERROR_OUTCOME',
        code: parsed.code,
        message: parsed.message,
      });
    } finally {
      isBusyRef.current = false;
      setIsSubmitting(false);
    }
  };

  const handleScanNext = () => {
    setResultState(null);
    setManualToken('');
    setLastToken('');
  };

  const canVerify = hasPermission('tickets:verify');
  const canCheckIn = hasPermission('tickets:check_in');

  return (
    <div className="space-y-6">
      <div className="border-b border-border pb-4">
        <h1 className="text-3xl font-bold text-primary-dark">Ticket Scanner</h1>
        <p className="mt-1 text-sm text-text-secondary">
          Scan or enter a ticket QR token to verify and check in attendees within the event&apos;s
          pre-event window.
        </p>
      </div>

      <div className="grid gap-6 lg:grid-cols-12">
        <Card className="space-y-5 p-6 lg:col-span-6">
          <Select
            id="scanner-event-select"
            label="Select Event"
            value={selectedEventId}
            onChange={(e) => {
              setSelectedEventId(e.target.value);
              setResultState(null);
            }}
          >
            <option value="">Choose an upcoming event</option>
            {events.map((evt) => (
              <option key={evt.id} value={evt.id}>
                {evt.name} ({evt.eventCode})
              </option>
            ))}
          </Select>

          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-sm font-medium text-primary-dark">Camera Scanner</span>
              {!isScanning ? (
                <Button
                  type="button"
                  variant="primary"
                  size="sm"
                  disabled={!selectedEventId || !canVerify || isSubmitting}
                  onClick={() => void handleStartScanning()}
                >
                  <Camera className="h-4 w-4" aria-hidden="true" />
                  Start Scanning
                </Button>
              ) : (
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => void stopCamera()}
                >
                  <CameraOff className="h-4 w-4" aria-hidden="true" />
                  Stop Scanning
                </Button>
              )}
            </div>

            <div className="relative min-h-[220px] overflow-hidden rounded-xl border border-dashed border-border bg-bg text-xs text-text-secondary">
              <div id={SCANNER_ELEMENT_ID} className="w-full" />
              {!isScanning && (
                <div className="flex min-h-[220px] flex-col items-center justify-center p-6 text-center">
                  <QrCode className="mx-auto mb-2 h-8 w-8 text-primary/60" aria-hidden="true" />
                  <p>Camera is off. Click &ldquo;Start Scanning&rdquo; to request camera access.</p>
                </div>
              )}
            </div>

            {cameraError && (
              <div
                role="alert"
                className="rounded-lg border border-error/30 bg-error/10 px-3 py-2 text-xs text-error"
              >
                {cameraError}
              </div>
            )}
          </div>

          <form onSubmit={handleManualSubmit} className="space-y-3 border-t border-border pt-4">
            <Input
              label="Manual QR Token"
              placeholder="Paste or enter opaque QR token..."
              value={manualToken}
              disabled={!selectedEventId || !canVerify || isSubmitting}
              onChange={(e) => setManualToken(e.target.value)}
            />
            <Button
              type="submit"
              variant="secondary"
              className="w-full"
              disabled={!selectedEventId || !manualToken.trim() || !canVerify}
              isLoading={isSubmitting}
            >
              Verify Ticket
            </Button>
          </form>
        </Card>

        <Card className="flex flex-col justify-between p-6 lg:col-span-6">
          <div>
            <h2 className="text-lg font-bold text-primary-dark">Verification Result</h2>
            <p className="mt-1 text-xs text-text-secondary">
              Server-side status and pre-event check-in window enforcement.
            </p>

            {!resultState && (
              <div className="mt-8 rounded-xl border border-dashed border-border bg-bg p-8 text-center text-sm text-text-secondary">
                Scan a QR code or submit a token to verify admission eligibility.
              </div>
            )}

            {resultState?.kind === 'SUCCESS' && (
              <div
                role="status"
                className="mt-5 space-y-3 rounded-xl border border-success/35 bg-success/10 p-5"
              >
                <div className="flex items-center justify-between">
                  <span className="inline-flex items-center gap-2 font-bold text-success">
                    <CheckCircle2 className="h-5 w-5" aria-hidden="true" />
                    Check-In Successful
                  </span>
                  <Badge variant="success">SUCCESS</Badge>
                </div>
                <p className="text-sm text-primary-dark">
                  Ticket <strong className="font-mono">{resultState.data.ticket.ticketNumber}</strong>{' '}
                  checked in for <strong>{resultState.data.event.name}</strong>.
                </p>
                <p className="text-xs text-text-secondary">
                  Checked in at {formatUtcDateTime(resultState.data.ticket.checkedInAt)}
                </p>
              </div>
            )}

            {resultState?.kind === 'VERIFY' && (
              <div className="mt-5 space-y-4 rounded-xl border border-border bg-bg p-5">
                <div className="flex items-center justify-between">
                  <span className="font-semibold text-primary-dark">
                    {resultState.data.outcome === 'VALID' ? 'Valid Ticket' : 'Verification Outcome'}
                  </span>
                  <Badge
                    variant={resultState.data.outcome === 'VALID' ? 'success' : 'warning'}
                  >
                    {resultState.data.outcome}
                  </Badge>
                </div>

                <p className="text-sm text-text-primary">{resultState.data.message}</p>

                {resultState.data.ticket && (
                  <p className="text-xs text-text-secondary">
                    Ticket:{' '}
                    <strong className="font-mono text-primary-dark">
                      {resultState.data.ticket.ticketNumber}
                    </strong>
                  </p>
                )}

                {resultState.data.event && (
                  <div className="space-y-1 text-xs text-text-secondary">
                    <p>
                      Event: <strong className="text-primary-dark">{resultState.data.event.name}</strong>
                    </p>
                    {resultState.data.outcome === 'NOT_YET_OPEN' &&
                      resultState.data.event.checkInOpensAt && (
                        <p className="flex items-center gap-1.5 text-warning">
                          <Clock className="h-3.5 w-3.5" aria-hidden="true" />
                          Opens at {formatUtcDateTime(resultState.data.event.checkInOpensAt)}
                        </p>
                      )}
                    {resultState.data.outcome === 'CHECK_IN_CLOSED' &&
                      resultState.data.event.checkInClosesAt && (
                        <p className="flex items-center gap-1.5 text-error">
                          <Clock className="h-3.5 w-3.5" aria-hidden="true" />
                          Closed at {formatUtcDateTime(resultState.data.event.checkInClosesAt)}
                        </p>
                      )}
                  </div>
                )}

                {resultState.data.outcome === 'VALID' && canCheckIn && (
                  <Button
                    type="button"
                    variant="primary"
                    className="w-full"
                    isLoading={isSubmitting}
                    onClick={() => void handleCheckIn()}
                  >
                    Check In
                  </Button>
                )}
              </div>
            )}

            {resultState?.kind === 'ERROR_OUTCOME' && (
              <div
                role="alert"
                className="mt-5 space-y-2 rounded-xl border border-error/35 bg-error/10 p-5"
              >
                <div className="flex items-center justify-between">
                  <span className="inline-flex items-center gap-2 font-bold text-error">
                    {resultState.code === 'CANCELLED' || resultState.code === 'INVALID' ? (
                      <ShieldAlert className="h-5 w-5" aria-hidden="true" />
                    ) : (
                      <AlertTriangle className="h-5 w-5" aria-hidden="true" />
                    )}
                    {resultState.code}
                  </span>
                  <Badge variant="danger">{resultState.code}</Badge>
                </div>
                <p className="text-sm text-primary-dark">{resultState.message}</p>
              </div>
            )}
          </div>

          {resultState && (
            <div className="mt-6 border-t border-border pt-4">
              <Button type="button" variant="outline" className="w-full" onClick={handleScanNext}>
                <RefreshCw className="h-4 w-4" aria-hidden="true" />
                Scan Next
              </Button>
            </div>
          )}
        </Card>
      </div>
    </div>
  );
}
