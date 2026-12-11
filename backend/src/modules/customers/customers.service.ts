import { AccountStatus, BookingStatus, Prisma, TicketStatus } from '@prisma/client';
import { AppError } from '../../shared/errors/AppError';
import { prisma } from '../../shared/prisma';
import { CustomerHistoryQuery, ListCustomersQuery } from './customers.validation';

export type EffectiveCustomerStatus = 'ACTIVE' | 'SUSPENDED' | 'PENDING_VERIFICATION';

function computeEffectiveStatus(
  status: AccountStatus,
  emailVerifiedAt: Date | null
): EffectiveCustomerStatus {
  if (status === AccountStatus.SUSPENDED) return 'SUSPENDED';
  if (!emailVerifiedAt) return 'PENDING_VERIFICATION';
  return 'ACTIVE';
}

export async function listCustomers(query: ListCustomersQuery) {
  const page = Number(query.page) || 1;
  const limit = Number(query.limit) || 20;
  const { search, status, verification, sortBy, sortOrder } = query;
  const skip = (page - 1) * limit;

  const where: Prisma.UserWhereInput = {
    role: { name: 'CUSTOMER' },
  };

  if (search) {
    const isUuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(search);
    where.OR = [
      { name: { contains: search, mode: 'insensitive' } },
      { email: { contains: search, mode: 'insensitive' } },
      ...(isUuid ? [{ id: search }] : []),
    ];
  }

  if (status === 'SUSPENDED') {
    where.status = AccountStatus.SUSPENDED;
  } else if (status === 'ACTIVE') {
    where.status = AccountStatus.ACTIVE;
    where.emailVerifiedAt = { not: null };
  } else if (status === 'PENDING_VERIFICATION') {
    where.status = AccountStatus.ACTIVE;
    where.emailVerifiedAt = null;
  }

  if (verification === 'VERIFIED') {
    where.emailVerifiedAt = { not: null };
  } else if (verification === 'UNVERIFIED') {
    where.emailVerifiedAt = null;
  }

  const orderBy: Prisma.UserOrderByWithRelationInput =
    sortBy === 'name'
      ? { name: sortOrder }
      : sortBy === 'bookingCount'
        ? { bookings: { _count: sortOrder } }
        : { createdAt: sortOrder };

  const [total, users] = await Promise.all([
    prisma.user.count({ where }),
    prisma.user.findMany({
      where,
      skip,
      take: limit,
      orderBy,
      select: {
        id: true,
        name: true,
        email: true,
        status: true,
        emailVerifiedAt: true,
        createdAt: true,
        _count: {
          select: { bookings: true },
        },
      },
    }),
  ]);

  return {
    items: users.map((u) => ({
      id: u.id,
      name: u.name,
      email: u.email,
      accountStatus: u.status,
      effectiveStatus: computeEffectiveStatus(u.status, u.emailVerifiedAt),
      emailVerifiedAt: u.emailVerifiedAt ? u.emailVerifiedAt.toISOString() : null,
      createdAt: u.createdAt.toISOString(),
      bookingCount: u._count.bookings,
    })),
    pagination: {
      page,
      limit,
      total,
      totalPages: Math.max(1, Math.ceil(total / limit)),
    },
  };
}

async function assertCustomerExists(customerId: string) {
  const user = await prisma.user.findFirst({
    where: {
      id: customerId,
      role: { name: 'CUSTOMER' },
    },
    select: {
      id: true,
      name: true,
      email: true,
      status: true,
      emailVerifiedAt: true,
      suspendedAt: true,
      suspendedReason: true,
      createdAt: true,
    },
  });

  if (!user) {
    throw new AppError({
      statusCode: 404,
      code: 'CUSTOMER_NOT_FOUND',
      message: 'Customer account not found.',
    });
  }

  return user;
}

export async function getCustomerDetails(customerId: string) {
  const user = await assertCustomerExists(customerId);

  const [totalBookings, confirmedBookings, cancelledBookings, totalTickets, usedTickets, cancelledTickets] =
    await Promise.all([
      prisma.booking.count({ where: { userId: customerId } }),
      prisma.booking.count({ where: { userId: customerId, status: BookingStatus.CONFIRMED } }),
      prisma.booking.count({ where: { userId: customerId, status: BookingStatus.CANCELLED } }),
      prisma.ticket.count({ where: { booking: { userId: customerId } } }),
      prisma.ticket.count({ where: { booking: { userId: customerId }, status: TicketStatus.USED } }),
      prisma.ticket.count({ where: { booking: { userId: customerId }, status: TicketStatus.CANCELLED } }),
    ]);

  return {
    profile: {
      id: user.id,
      name: user.name,
      email: user.email,
      accountStatus: user.status,
      effectiveStatus: computeEffectiveStatus(user.status, user.emailVerifiedAt),
      emailVerifiedAt: user.emailVerifiedAt ? user.emailVerifiedAt.toISOString() : null,
      suspendedAt: user.suspendedAt ? user.suspendedAt.toISOString() : null,
      suspendedReason: user.suspendedReason,
      createdAt: user.createdAt.toISOString(),
    },
    bookingSummary: {
      totalBookings,
      confirmedBookings,
      cancelledBookings,
    },
    ticketSummary: {
      totalTickets,
      usedTickets,
      cancelledTickets,
    },
  };
}

export async function getCustomerBookings(customerId: string, query: CustomerHistoryQuery) {
  await assertCustomerExists(customerId);
  const page = Number(query.page) || 1;
  const limit = Number(query.limit) || 10;
  const skip = (page - 1) * limit;

  const [total, bookings] = await Promise.all([
    prisma.booking.count({ where: { userId: customerId } }),
    prisma.booking.findMany({
      where: { userId: customerId },
      skip,
      take: limit,
      orderBy: { bookedAt: 'desc' },
      select: {
        id: true,
        tickets: true,
        totalPrice: true,
        status: true,
        bookedAt: true,
        cancelledAt: true,
        event: {
          select: {
            id: true,
            name: true,
            eventCode: true,
            startsAt: true,
          },
        },
      },
    }),
  ]);

  return {
    items: bookings.map((b) => ({
      id: b.id,
      bookingReference: b.id.slice(0, 8).toUpperCase(),
      tickets: b.tickets,
      totalPrice: b.totalPrice.toFixed(2),
      status: b.status,
      bookedAt: b.bookedAt.toISOString(),
      cancelledAt: b.cancelledAt ? b.cancelledAt.toISOString() : null,
      event: {
        id: b.event.id,
        name: b.event.name,
        eventCode: b.event.eventCode,
        startsAt: b.event.startsAt.toISOString(),
      },
    })),
    pagination: {
      page,
      limit,
      total,
      totalPages: Math.max(1, Math.ceil(total / limit)),
    },
  };
}

export async function getCustomerTickets(customerId: string, query: CustomerHistoryQuery) {
  await assertCustomerExists(customerId);
  const page = Number(query.page) || 1;
  const limit = Number(query.limit) || 10;
  const skip = (page - 1) * limit;

  const [total, tickets] = await Promise.all([
    prisma.ticket.count({ where: { booking: { userId: customerId } } }),
    prisma.ticket.findMany({
      where: { booking: { userId: customerId } },
      skip,
      take: limit,
      orderBy: { issuedAt: 'desc' },
      select: {
        id: true,
        ticketNumber: true,
        status: true,
        issuedAt: true,
        checkedInAt: true,
        booking: {
          select: {
            event: {
              select: {
                id: true,
                name: true,
                eventCode: true,
              },
            },
          },
        },
      },
    }),
  ]);

  return {
    items: tickets.map((t) => ({
      id: t.id,
      ticketNumber: t.ticketNumber,
      status: t.status,
      issuedAt: t.issuedAt.toISOString(),
      checkedInAt: t.checkedInAt ? t.checkedInAt.toISOString() : null,
      event: {
        id: t.booking.event.id,
        name: t.booking.event.name,
        eventCode: t.booking.event.eventCode,
      },
    })),
    pagination: {
      page,
      limit,
      total,
      totalPages: Math.max(1, Math.ceil(total / limit)),
    },
  };
}

export async function updateCustomerStatus(params: {
  customerId: string;
  adminUserId: string;
  status: AccountStatus;
  reason?: string;
}) {
  const user = await assertCustomerExists(params.customerId);

  if (user.status === params.status) {
    return {
      id: user.id,
      accountStatus: user.status,
      effectiveStatus: computeEffectiveStatus(user.status, user.emailVerifiedAt),
    };
  }

  const now = new Date();
  const updated = await prisma.$transaction(async (tx) => {
    const nextUser = await tx.user.update({
      where: { id: user.id },
      data:
        params.status === AccountStatus.SUSPENDED
          ? {
              status: AccountStatus.SUSPENDED,
              suspendedAt: now,
              suspendedReason: params.reason ?? null,
              suspendedByUserId: params.adminUserId,
            }
          : {
              status: AccountStatus.ACTIVE,
              suspendedAt: null,
              suspendedReason: null,
              suspendedByUserId: null,
            },
      select: {
        id: true,
        status: true,
        emailVerifiedAt: true,
        suspendedAt: true,
        suspendedReason: true,
      },
    });

    await tx.auditLog.create({
      data: {
        actorUserId: params.adminUserId,
        targetUserId: user.id,
        action:
          params.status === AccountStatus.SUSPENDED
            ? 'CUSTOMER_SUSPENDED'
            : 'CUSTOMER_ACTIVATED',
        reason: params.reason ?? null,
        metadata: {
          previousStatus: user.status,
          nextStatus: params.status,
        },
      },
    });

    return nextUser;
  });

  return {
    id: updated.id,
    accountStatus: updated.status,
    effectiveStatus: computeEffectiveStatus(updated.status, updated.emailVerifiedAt),
    suspendedAt: updated.suspendedAt ? updated.suspendedAt.toISOString() : null,
    suspendedReason: updated.suspendedReason,
  };
}

export async function resendCustomerVerification(params: {
  customerId: string;
  adminUserId: string;
}) {
  const user = await assertCustomerExists(params.customerId);

  if (user.emailVerifiedAt) {
    throw new AppError({
      statusCode: 400,
      code: 'ALREADY_VERIFIED',
      message: 'Customer email is already verified.',
    });
  }

  const { resendVerificationEmail } = await import('../auth/auth.service');
  const result = await resendVerificationEmail(user.email);

  await prisma.auditLog.create({
    data: {
      actorUserId: params.adminUserId,
      targetUserId: user.id,
      action: 'VERIFICATION_RESENT',
      metadata: {
        email: user.email,
      },
    },
  });

  return result;
}

export async function getCustomerAuditLogs(customerId: string, query: CustomerHistoryQuery) {
  await assertCustomerExists(customerId);
  const page = Number(query.page) || 1;
  const limit = Number(query.limit) || 10;
  const skip = (page - 1) * limit;

  const [total, logs] = await Promise.all([
    prisma.auditLog.count({ where: { targetUserId: customerId } }),
    prisma.auditLog.findMany({
      where: { targetUserId: customerId },
      skip,
      take: limit,
      orderBy: { createdAt: 'desc' },
    }),
  ]);

  return {
    items: logs.map((l) => ({
      id: l.id,
      actorUserId: l.actorUserId,
      action: l.action,
      reason: l.reason,
      metadata: l.metadata,
      createdAt: l.createdAt.toISOString(),
    })),
    pagination: {
      page,
      limit,
      total,
      totalPages: Math.max(1, Math.ceil(total / limit)),
    },
  };
}
