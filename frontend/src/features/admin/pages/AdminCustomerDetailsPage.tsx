import { useCallback, useEffect, useState } from 'react';
import { ArrowLeft, Mail, ShieldAlert, ShieldCheck } from 'lucide-react';
import { Link, useParams } from 'react-router-dom';
import { ErrorState } from '../../../components/common/ErrorState';
import { LoadingState } from '../../../components/common/LoadingState';
import { Pagination } from '../../../components/common/Pagination';
import { Badge } from '../../../components/ui/Badge';
import { Button } from '../../../components/ui/Button';
import { Card } from '../../../components/ui/Card';
import { Input } from '../../../components/ui/Input';
import { Dialog } from '../../../components/ui/Dialog';
import { useAuth } from '../../../context/auth-context';
import { useToast } from '../../../context/toast-context';
import { extractApiError } from '../../../services/api-client';
import {
  AdminCustomerAuditLogItem,
  AdminCustomerBookingItem,
  AdminCustomerDetails,
  AdminCustomerTicketItem,
  fetchAdminCustomerAuditLogs,
  fetchAdminCustomerBookings,
  fetchAdminCustomerDetails,
  fetchAdminCustomerTickets,
  PaginationMeta,
  resendAdminCustomerVerification,
  updateAdminCustomerStatus,
} from '../api/customers-api';

type TabKey = 'overview' | 'bookings' | 'tickets' | 'activity';

export function AdminCustomerDetailsPage() {
  const { id } = useParams<{ id: string }>();
  const { hasPermission } = useAuth();
  const { showToast } = useToast();

  const canUpdateStatus = hasPermission('customers:update_status');
  const canResend = hasPermission('customers:resend_verification');

  const [details, setDetails] = useState<AdminCustomerDetails | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<TabKey>('overview');

  const [bookings, setBookings] = useState<AdminCustomerBookingItem[]>([]);
  const [bookingsPage, setBookingsPage] = useState(1);
  const [bookingsMeta, setBookingsMeta] = useState<PaginationMeta>({
    page: 1,
    limit: 10,
    total: 0,
    totalPages: 1,
  });

  const [tickets, setTickets] = useState<AdminCustomerTicketItem[]>([]);
  const [ticketsPage, setTicketsPage] = useState(1);
  const [ticketsMeta, setTicketsMeta] = useState<PaginationMeta>({
    page: 1,
    limit: 10,
    total: 0,
    totalPages: 1,
  });

  const [auditLogs, setAuditLogs] = useState<AdminCustomerAuditLogItem[]>([]);
  const [auditPage, setAuditPage] = useState(1);
  const [auditMeta, setAuditMeta] = useState<PaginationMeta>({
    page: 1,
    limit: 10,
    total: 0,
    totalPages: 1,
  });

  const [suspendOpen, setSuspendOpen] = useState(false);
  const [suspendReason, setSuspendReason] = useState('');
  const [isBusy, setIsBusy] = useState(false);

  const loadDetails = useCallback(async () => {
    if (!id) return;
    setIsLoading(true);
    setError(null);
    try {
      const data = await fetchAdminCustomerDetails(id);
      setDetails(data);
    } catch (err) {
      setError(extractApiError(err).message);
    } finally {
      setIsLoading(false);
    }
  }, [id]);

  useEffect(() => {
    void loadDetails();
  }, [loadDetails]);

  useEffect(() => {
    if (!id || activeTab !== 'bookings') return;
    void fetchAdminCustomerBookings(id, bookingsPage, 10).then((res) => {
      setBookings(res.items);
      setBookingsMeta(res.pagination);
    });
  }, [id, activeTab, bookingsPage]);

  useEffect(() => {
    if (!id || activeTab !== 'tickets') return;
    void fetchAdminCustomerTickets(id, ticketsPage, 10).then((res) => {
      setTickets(res.items);
      setTicketsMeta(res.pagination);
    });
  }, [id, activeTab, ticketsPage]);

  useEffect(() => {
    if (!id || activeTab !== 'activity') return;
    void fetchAdminCustomerAuditLogs(id, auditPage, 10).then((res) => {
      setAuditLogs(res.items);
      setAuditMeta(res.pagination);
    });
  }, [id, activeTab, auditPage]);

  const handleSuspend = async () => {
    if (!id) return;
    setIsBusy(true);
    try {
      await updateAdminCustomerStatus(id, 'SUSPENDED', suspendReason.trim() || undefined);
      showToast({ title: 'Customer suspended', variant: 'info' });
      setSuspendOpen(false);
      setSuspendReason('');
      await loadDetails();
    } catch (err) {
      showToast({ title: 'Action failed', description: extractApiError(err).message, variant: 'error' });
    } finally {
      setIsBusy(false);
    }
  };

  const handleActivate = async () => {
    if (!id) return;
    setIsBusy(true);
    try {
      await updateAdminCustomerStatus(id, 'ACTIVE');
      showToast({ title: 'Customer activated', variant: 'success' });
      await loadDetails();
    } catch (err) {
      showToast({ title: 'Action failed', description: extractApiError(err).message, variant: 'error' });
    } finally {
      setIsBusy(false);
    }
  };

  const handleResend = async () => {
    if (!id) return;
    setIsBusy(true);
    try {
      const res = await resendAdminCustomerVerification(id);
      showToast({ title: 'Verification email queued', description: res.message, variant: 'success' });
    } catch (err) {
      showToast({ title: 'Resend failed', description: extractApiError(err).message, variant: 'error' });
    } finally {
      setIsBusy(false);
    }
  };

  if (isLoading) return <LoadingState count={3} />;
  if (error || !details) return <ErrorState message={error ?? 'Customer not found'} onRetry={() => void loadDetails()} />;

  const { profile, bookingSummary, ticketSummary } = details;

  return (
    <div className="space-y-6">
      <Link
        to="/admin/customers"
        className="inline-flex items-center gap-1.5 text-sm font-medium text-text-secondary hover:text-primary"
      >
        <ArrowLeft className="h-4 w-4" />
        Back to Customer Directory
      </Link>

      <Card className="p-6">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <div className="flex items-center gap-2.5">
              <h1 className="text-2xl font-bold text-primary-dark">{profile.name}</h1>
              <Badge
                variant={
                  profile.effectiveStatus === 'ACTIVE'
                    ? 'success'
                    : profile.effectiveStatus === 'SUSPENDED'
                      ? 'danger'
                      : 'warning'
                }
              >
                {profile.effectiveStatus}
              </Badge>
            </div>
            <p className="mt-1 text-sm text-text-secondary">{profile.email}</p>
            <p className="mt-1 font-mono text-xs text-text-secondary">ID: {profile.id}</p>
          </div>

          <div className="flex flex-wrap gap-2">
            {canResend && !profile.emailVerifiedAt && (
              <Button variant="outline" size="sm" disabled={isBusy} onClick={() => void handleResend()}>
                <Mail className="h-4 w-4" />
                Resend Verification
              </Button>
            )}
            {canUpdateStatus &&
              (profile.accountStatus === 'ACTIVE' ? (
                <Button variant="danger" size="sm" disabled={isBusy} onClick={() => setSuspendOpen(true)}>
                  <ShieldAlert className="h-4 w-4" />
                  Suspend
                </Button>
              ) : (
                <Button variant="outline" size="sm" disabled={isBusy} onClick={() => void handleActivate()}>
                  <ShieldCheck className="h-4 w-4" />
                  Activate
                </Button>
              ))}
          </div>
        </div>
      </Card>

      <div className="flex gap-2 border-b border-border pb-2">
        {(['overview', 'bookings', 'tickets', 'activity'] as TabKey[]).map((tab) => (
          <Button
            key={tab}
            size="sm"
            variant={activeTab === tab ? 'primary' : 'ghost'}
            onClick={() => setActiveTab(tab)}
          >
            {tab === 'overview'
              ? 'Overview'
              : tab === 'bookings'
                ? 'Bookings'
                : tab === 'tickets'
                  ? 'Tickets'
                  : 'Account Activity'}
          </Button>
        ))}
      </div>

      {activeTab === 'overview' && (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          <Card className="p-5">
            <h2 className="text-sm font-semibold text-primary-dark">Profile &amp; Verification</h2>
            <dl className="mt-3 space-y-2 text-sm">
              <div className="flex justify-between">
                <dt className="text-text-secondary">Email Verified</dt>
                <dd className="font-medium">
                  {profile.emailVerifiedAt ? new Date(profile.emailVerifiedAt).toLocaleString() : 'Unverified'}
                </dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-text-secondary">Registered</dt>
                <dd>{new Date(profile.createdAt).toLocaleDateString()}</dd>
              </div>
              {profile.suspendedReason && (
                <div className="pt-2 text-xs text-error">Reason: {profile.suspendedReason}</div>
              )}
            </dl>
          </Card>

          <Card className="p-5">
            <h2 className="text-sm font-semibold text-primary-dark">Booking Summary</h2>
            <dl className="mt-3 space-y-2 text-sm">
              <div className="flex justify-between">
                <dt className="text-text-secondary">Total Bookings</dt>
                <dd className="font-semibold">{bookingSummary.totalBookings}</dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-text-secondary">Confirmed</dt>
                <dd className="text-success font-medium">{bookingSummary.confirmedBookings}</dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-text-secondary">Cancelled</dt>
                <dd className="text-text-secondary">{bookingSummary.cancelledBookings}</dd>
              </div>
            </dl>
          </Card>

          <Card className="p-5">
            <h2 className="text-sm font-semibold text-primary-dark">Ticket Summary</h2>
            <dl className="mt-3 space-y-2 text-sm">
              <div className="flex justify-between">
                <dt className="text-text-secondary">Total Issued</dt>
                <dd className="font-semibold">{ticketSummary.totalTickets}</dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-text-secondary">Used (Checked In)</dt>
                <dd className="text-success font-medium">{ticketSummary.usedTickets}</dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-text-secondary">Cancelled</dt>
                <dd className="text-text-secondary">{ticketSummary.cancelledTickets}</dd>
              </div>
            </dl>
          </Card>
        </div>
      )}

      {activeTab === 'bookings' && (
        <Card className="overflow-hidden">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-border bg-bg text-xs uppercase text-text-secondary">
              <tr>
                <th className="px-4 py-3">Reference</th>
                <th className="px-4 py-3">Event</th>
                <th className="px-4 py-3">Qty</th>
                <th className="px-4 py-3">Total</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3">Booked At</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {bookings.map((b) => (
                <tr key={b.id}>
                  <td className="px-4 py-3 font-mono text-xs">{b.bookingReference}</td>
                  <td className="px-4 py-3 font-medium">{b.event.name}</td>
                  <td className="px-4 py-3">{b.tickets}</td>
                  <td className="px-4 py-3">₹{b.totalPrice}</td>
                  <td className="px-4 py-3">
                    <Badge variant={b.status === 'CONFIRMED' ? 'success' : 'neutral'}>{b.status}</Badge>
                  </td>
                  <td className="px-4 py-3 text-text-secondary">{new Date(b.bookedAt).toLocaleString()}</td>
                </tr>
              ))}
            </tbody>
          </table>
          {bookingsMeta.totalPages > 1 && (
            <div className="p-3">
              <Pagination page={bookingsMeta.page} totalPages={bookingsMeta.totalPages} onPageChange={setBookingsPage} />
            </div>
          )}
        </Card>
      )}

      {activeTab === 'tickets' && (
        <Card className="overflow-hidden">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-border bg-bg text-xs uppercase text-text-secondary">
              <tr>
                <th className="px-4 py-3">Ticket #</th>
                <th className="px-4 py-3">Event</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3">Issued</th>
                <th className="px-4 py-3">Checked In</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {tickets.map((t) => (
                <tr key={t.id}>
                  <td className="px-4 py-3 font-mono text-xs">{t.ticketNumber}</td>
                  <td className="px-4 py-3 font-medium">{t.event.name}</td>
                  <td className="px-4 py-3">
                    <Badge variant={t.status === 'ISSUED' ? 'success' : t.status === 'USED' ? 'info' : 'neutral'}>
                      {t.status}
                    </Badge>
                  </td>
                  <td className="px-4 py-3 text-text-secondary">{new Date(t.issuedAt).toLocaleString()}</td>
                  <td className="px-4 py-3 text-text-secondary">
                    {t.checkedInAt ? new Date(t.checkedInAt).toLocaleString() : '—'}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          {ticketsMeta.totalPages > 1 && (
            <div className="p-3">
              <Pagination page={ticketsMeta.page} totalPages={ticketsMeta.totalPages} onPageChange={setTicketsPage} />
            </div>
          )}
        </Card>
      )}

      {activeTab === 'activity' && (
        <Card className="overflow-hidden">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-border bg-bg text-xs uppercase text-text-secondary">
              <tr>
                <th className="px-4 py-3">Action</th>
                <th className="px-4 py-3">Reason</th>
                <th className="px-4 py-3">Timestamp</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {auditLogs.map((l) => (
                <tr key={l.id}>
                  <td className="px-4 py-3 font-medium">{l.action}</td>
                  <td className="px-4 py-3 text-text-secondary">{l.reason ?? '—'}</td>
                  <td className="px-4 py-3 text-text-secondary">{new Date(l.createdAt).toLocaleString()}</td>
                </tr>
              ))}
            </tbody>
          </table>
          {auditMeta.totalPages > 1 && (
            <div className="p-3">
              <Pagination page={auditMeta.page} totalPages={auditMeta.totalPages} onPageChange={setAuditPage} />
            </div>
          )}
        </Card>
      )}

      <Dialog
        open={suspendOpen}
        onClose={() => {
          setSuspendOpen(false);
          setSuspendReason('');
        }}
        title="Suspend Customer Account"
        description={`Suspending ${profile.name} (${profile.email}) will immediately block them from logging in or accessing protected APIs.`}
      >
        <div className="space-y-4">
          <Input
            label="Reason (optional)"
            placeholder="e.g. Policy violation"
            value={suspendReason}
            onChange={(e) => setSuspendReason(e.target.value)}
          />
          <div className="flex justify-end gap-2">
            <Button variant="outline" onClick={() => setSuspendOpen(false)}>
              Cancel
            </Button>
            <Button variant="danger" isLoading={isBusy} onClick={() => void handleSuspend()}>
              Confirm Suspension
            </Button>
          </div>
        </div>
      </Dialog>
    </div>
  );
}
