import { useCallback, useEffect, useState } from 'react';
import { Eye, Mail, Search, ShieldAlert, ShieldCheck } from 'lucide-react';
import { Link } from 'react-router-dom';
import { EmptyState } from '../../../components/common/EmptyState';
import { ErrorState } from '../../../components/common/ErrorState';
import { LoadingState } from '../../../components/common/LoadingState';
import { Pagination } from '../../../components/common/Pagination';
import { Badge } from '../../../components/ui/Badge';
import { Button } from '../../../components/ui/Button';
import { Card } from '../../../components/ui/Card';
import { Input } from '../../../components/ui/Input';
import { Dialog } from '../../../components/ui/Dialog';
import { Select } from '../../../components/ui/Select';
import { useAuth } from '../../../context/auth-context';
import { useToast } from '../../../context/toast-context';
import { extractApiError } from '../../../services/api-client';
import {
  AdminCustomerListItem,
  EffectiveCustomerStatus,
  fetchAdminCustomers,
  PaginationMeta,
  resendAdminCustomerVerification,
  updateAdminCustomerStatus,
} from '../api/customers-api';

function StatusBadge({ status }: { status: EffectiveCustomerStatus }) {
  if (status === 'ACTIVE') return <Badge variant="success">Active</Badge>;
  if (status === 'SUSPENDED') return <Badge variant="danger">Suspended</Badge>;
  return <Badge variant="warning">Pending Verification</Badge>;
}

export function AdminCustomersPage() {
  const { hasPermission } = useAuth();
  const { showToast } = useToast();
  const canUpdateStatus = hasPermission('customers:update_status');
  const canResend = hasPermission('customers:resend_verification');

  const [items, setItems] = useState<AdminCustomerListItem[]>([]);
  const [pagination, setPagination] = useState<PaginationMeta>({
    page: 1,
    limit: 20,
    total: 0,
    totalPages: 1,
  });
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [verificationFilter, setVerificationFilter] = useState('ALL');
  const [sortBy, setSortBy] = useState('createdAt');
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(20);

  const [suspendTarget, setSuspendTarget] = useState<AdminCustomerListItem | null>(null);
  const [suspendReason, setSuspendReason] = useState('');
  const [actionBusyId, setActionBusyId] = useState<string | null>(null);

  const loadCustomers = useCallback(
    async (signal?: AbortSignal) => {
      setIsLoading(true);
      setError(null);
      try {
        const res = await fetchAdminCustomers(
          {
            page,
            limit: pageSize,
            search: search.trim() || undefined,
            status: statusFilter,
            verification: verificationFilter,
            sortBy,
            sortOrder: sortBy === 'name' ? 'asc' : 'desc',
          },
          signal
        );
        setItems(res.items);
        setPagination(res.pagination);
      } catch (err) {
        if ((err as { name?: string })?.name === 'CanceledError') return;
        setError(extractApiError(err).message);
      } finally {
        setIsLoading(false);
      }
    },
    [page, pageSize, search, statusFilter, verificationFilter, sortBy]
  );

  useEffect(() => {
    const controller = new AbortController();
    void loadCustomers(controller.signal);
    return () => controller.abort();
  }, [loadCustomers]);

  const handleConfirmSuspend = async () => {
    if (!suspendTarget) return;
    setActionBusyId(suspendTarget.id);
    try {
      await updateAdminCustomerStatus(
        suspendTarget.id,
        'SUSPENDED',
        suspendReason.trim() || undefined
      );
      showToast({
        title: 'Customer suspended',
        description: `${suspendTarget.name} can no longer sign in or access protected APIs.`,
        variant: 'info',
      });
      setSuspendTarget(null);
      setSuspendReason('');
      await loadCustomers();
    } catch (err) {
      showToast({ title: 'Action failed', description: extractApiError(err).message, variant: 'error' });
    } finally {
      setActionBusyId(null);
    }
  };

  const handleActivate = async (customer: AdminCustomerListItem) => {
    setActionBusyId(customer.id);
    try {
      await updateAdminCustomerStatus(customer.id, 'ACTIVE');
      showToast({
        title: 'Customer activated',
        description: `${customer.name} has been reactivated.`,
        variant: 'success',
      });
      await loadCustomers();
    } catch (err) {
      showToast({ title: 'Action failed', description: extractApiError(err).message, variant: 'error' });
    } finally {
      setActionBusyId(null);
    }
  };

  const handleResend = async (customer: AdminCustomerListItem) => {
    setActionBusyId(customer.id);
    try {
      const res = await resendAdminCustomerVerification(customer.id);
      showToast({ title: 'Verification email queued', description: res.message, variant: 'success' });
    } catch (err) {
      showToast({ title: 'Resend failed', description: extractApiError(err).message, variant: 'error' });
    } finally {
      setActionBusyId(null);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-primary-dark">Customer Directory</h1>
        <p className="mt-1 text-sm text-text-secondary">
          Inspect customer accounts, verification status, booking counts, and account access.
        </p>
      </div>

      <Card className="p-4 sm:p-5">
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <div className="relative">
            <Input
              label="Search"
              placeholder="Name, email, or UUID..."
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(1);
              }}
            />
            <Search className="pointer-events-none absolute right-3 top-9 h-4 w-4 text-text-secondary" />
          </div>
          <Select
            label="Account Status"
            value={statusFilter}
            onChange={(e) => {
              setStatusFilter(e.target.value);
              setPage(1);
            }}
          >
            <option value="ALL">All Customers</option>
            <option value="ACTIVE">Active</option>
            <option value="SUSPENDED">Suspended</option>
            <option value="PENDING_VERIFICATION">Pending Verification</option>
          </Select>
          <Select
            label="Email Verification"
            value={verificationFilter}
            onChange={(e) => {
              setVerificationFilter(e.target.value);
              setPage(1);
            }}
          >
            <option value="ALL">All</option>
            <option value="VERIFIED">Verified</option>
            <option value="UNVERIFIED">Unverified</option>
          </Select>
          <Select
            label="Sort By"
            value={sortBy}
            onChange={(e) => {
              setSortBy(e.target.value);
              setPage(1);
            }}
          >
            <option value="createdAt">Newest Registered</option>
            <option value="name">Name (A–Z)</option>
            <option value="bookingCount">Most Bookings</option>
          </Select>
        </div>
      </Card>

      {isLoading ? (
        <LoadingState count={4} />
      ) : error ? (
        <ErrorState message={error} onRetry={() => void loadCustomers()} />
      ) : items.length === 0 ? (
        <EmptyState
          title="No customers found"
          description="Try adjusting your search or filter criteria."
        />
      ) : (
        <Card className="overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-border bg-bg text-xs uppercase text-text-secondary">
                <tr>
                  <th className="px-4 py-3">Customer</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3">Email</th>
                  <th className="px-4 py-3">Bookings</th>
                  <th className="px-4 py-3">Registered</th>
                  <th className="px-4 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {items.map((c) => {
                  const busy = actionBusyId === c.id;
                  return (
                    <tr key={c.id} className="hover:bg-bg/50">
                      <td className="px-4 py-3">
                        <div className="font-medium text-primary-dark">{c.name}</div>
                        <div className="font-mono text-xs text-text-secondary">{c.id.slice(0, 8)}</div>
                      </td>
                      <td className="px-4 py-3">
                        <StatusBadge status={c.effectiveStatus} />
                      </td>
                      <td className="px-4 py-3">
                        <div>{c.email}</div>
                        <div className="text-xs text-text-secondary">
                          {c.emailVerifiedAt ? 'Verified' : 'Unverified'}
                        </div>
                      </td>
                      <td className="px-4 py-3 font-medium">{c.bookingCount}</td>
                      <td className="px-4 py-3 text-text-secondary">
                        {new Date(c.createdAt).toLocaleDateString()}
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex justify-end gap-1.5">
                          <Link to={`/admin/customers/${c.id}`}>
                            <Button variant="outline" size="sm" aria-label={`View ${c.name}`}>
                              <Eye className="h-3.5 w-3.5" />
                              View
                            </Button>
                          </Link>
                          {canResend && !c.emailVerifiedAt && (
                            <Button
                              variant="outline"
                              size="sm"
                              disabled={busy}
                              onClick={() => void handleResend(c)}
                              title="Resend verification email"
                            >
                              <Mail className="h-3.5 w-3.5" />
                            </Button>
                          )}
                          {canUpdateStatus &&
                            (c.accountStatus === 'ACTIVE' ? (
                              <Button
                                variant="danger"
                                size="sm"
                                disabled={busy}
                                onClick={() => setSuspendTarget(c)}
                              >
                                <ShieldAlert className="h-3.5 w-3.5" />
                                Suspend
                              </Button>
                            ) : (
                              <Button
                                variant="outline"
                                size="sm"
                                disabled={busy}
                                onClick={() => void handleActivate(c)}
                              >
                                <ShieldCheck className="h-3.5 w-3.5" />
                                Activate
                              </Button>
                            ))}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </Card>
      )}

      <Pagination
        page={pagination.page}
        totalPages={pagination.totalPages}
        onPageChange={setPage}
        pageSize={pageSize}
        onPageSizeChange={(nextSize) => {
          setPageSize(nextSize);
          setPage(1);
        }}
      />

      <Dialog
        open={Boolean(suspendTarget)}
        onClose={() => {
          setSuspendTarget(null);
          setSuspendReason('');
        }}
        title="Suspend Customer Account"
        description={
          suspendTarget
            ? `Suspending ${suspendTarget.name} (${suspendTarget.email}) will immediately block them from logging in or accessing protected APIs.`
            : undefined
        }
      >
        <div className="space-y-4">
          <Input
            label="Reason (optional)"
            placeholder="e.g. Policy violation or chargeback investigation"
            value={suspendReason}
            onChange={(e) => setSuspendReason(e.target.value)}
          />
          <div className="flex justify-end gap-2">
            <Button
              variant="outline"
              onClick={() => {
                setSuspendTarget(null);
                setSuspendReason('');
              }}
            >
              Cancel
            </Button>
            <Button
              variant="danger"
              isLoading={Boolean(actionBusyId)}
              onClick={() => void handleConfirmSuspend()}
            >
              Confirm Suspension
            </Button>
          </div>
        </div>
      </Dialog>
    </div>
  );
}
