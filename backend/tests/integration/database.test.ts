import { BookingStatus, EventCategory, PrismaClient } from '@prisma/client';
import { randomUUID } from 'crypto';

const prisma = new PrismaClient();

describe('PostgreSQL Database Schema & Integrity Constraints (DB-001..DB-016)', () => {
  let customerRoleId: string;

  beforeAll(async () => {
    await prisma.$connect();

    await prisma.ticket.deleteMany();

    await prisma.booking.deleteMany();
    await prisma.event.deleteMany();
    await prisma.user.deleteMany();
    await prisma.rolePermission.deleteMany();
    await prisma.permission.deleteMany();
    await prisma.role.deleteMany();

    const customerRole = await prisma.role.create({
      data: { name: 'CUSTOMER', description: 'Customer role for DB tests' },
    });
    customerRoleId = customerRole.id;
  });

  afterEach(async () => {
    await prisma.ticket.deleteMany();
    await prisma.booking.deleteMany();
    await prisma.event.deleteMany();
    await prisma.user.deleteMany();
  });

  afterAll(async () => {
    await prisma.ticket.deleteMany();
    await prisma.booking.deleteMany();
    await prisma.event.deleteMany();
    await prisma.user.deleteMany();
    await prisma.rolePermission.deleteMany();
    await prisma.permission.deleteMany();
    await prisma.role.deleteMany();
    await prisma.$disconnect();
  });

  it('DB-001: Database connection works', async () => {
    const result = await prisma.$queryRaw<Array<{ ok: number }>>`SELECT 1 AS ok`;
    expect(result[0]?.ok).toBe(1);
  });

  it('DB-002: User can be created', async () => {
    const user = await prisma.user.create({
      data: {
        name: 'Alice Customer',
        email: 'alice@example.com',
        passwordHash: 'hashed-password',
        roleId: customerRoleId,
      },
    });

    expect(user.id).toBeDefined();
    expect(user.email).toBe('alice@example.com');
    expect(user.roleId).toBe(customerRoleId);
  });

  it('DB-003: Duplicate user email is rejected', async () => {
    await prisma.user.create({
      data: {
        name: 'User One',
        email: 'dup@example.com',
        passwordHash: 'hash1',
        roleId: customerRoleId,
      },
    });

    await expect(
      prisma.user.create({
        data: {
          name: 'User Two',
          email: 'dup@example.com',
          passwordHash: 'hash2',
          roleId: customerRoleId,
        },
      })
    ).rejects.toThrow();
  });

  it('DB-004: Role name must be unique', async () => {
    await expect(
      prisma.role.create({
        data: { name: 'CUSTOMER', description: 'Duplicate role' },
      })
    ).rejects.toThrow();
  });

  it('DB-005: Permission key must be unique', async () => {
    await prisma.permission.create({
      data: { key: 'test:perm', description: 'First permission' },
    });

    await expect(
      prisma.permission.create({
        data: { key: 'test:perm', description: 'Duplicate permission' },
      })
    ).rejects.toThrow();
  });

  it('DB-006: Duplicate RolePermission assignment is rejected', async () => {
    const perm = await prisma.permission.create({
      data: { key: 'test:dup_rp', description: 'RolePermission test' },
    });

    await prisma.rolePermission.create({
      data: { roleId: customerRoleId, permissionId: perm.id },
    });

    await expect(
      prisma.rolePermission.create({
        data: { roleId: customerRoleId, permissionId: perm.id },
      })
    ).rejects.toThrow();
  });

  it('DB-007: User must reference a valid role', async () => {
    await expect(
      prisma.user.create({
        data: {
          name: 'Orphan User',
          email: 'orphan@example.com',
          passwordHash: 'hash',
          roleId: randomUUID(),
        },
      })
    ).rejects.toThrow();
  });

  it('DB-008: Event code must be unique', async () => {
    await prisma.event.create({
      data: {
        eventCode: 'EVT-UNIQUE-1',
        name: 'Concert One',
        venue: 'Arena A',
        category: EventCategory.CONCERT,
        startsAt: new Date(Date.now() + 86400000),
        ticketPrice: '50.00',
        availableSeats: 100,
      },
    });

    await expect(
      prisma.event.create({
        data: {
          eventCode: 'EVT-UNIQUE-1',
          name: 'Concert Two',
          venue: 'Arena B',
          category: EventCategory.CONCERT,
          startsAt: new Date(Date.now() + 86400000),
          ticketPrice: '60.00',
          availableSeats: 50,
        },
      })
    ).rejects.toThrow();
  });

  it('DB-009: Negative ticket price is rejected by PostgreSQL CHECK constraint', async () => {
    await expect(
      prisma.event.create({
        data: {
          eventCode: 'EVT-NEG-PRICE',
          name: 'Invalid Price Event',
          venue: 'Venue',
          category: EventCategory.CONFERENCE,
          startsAt: new Date(Date.now() + 86400000),
          ticketPrice: '-1.00',
          availableSeats: 10,
        },
      })
    ).rejects.toThrow();
  });

  it('DB-010: Negative available seats are rejected by PostgreSQL CHECK constraint', async () => {
    await expect(
      prisma.event.create({
        data: {
          eventCode: 'EVT-NEG-SEATS',
          name: 'Invalid Seats Event',
          venue: 'Venue',
          category: EventCategory.SPORTS,
          startsAt: new Date(Date.now() + 86400000),
          ticketPrice: '25.00',
          availableSeats: -5,
        },
      })
    ).rejects.toThrow();
  });

  it('DB-011: Booking must reference a valid user', async () => {
    const event = await prisma.event.create({
      data: {
        eventCode: 'EVT-BK-USER',
        name: 'Booking User FK Test',
        venue: 'Hall',
        category: EventCategory.THEATRE,
        startsAt: new Date(Date.now() + 86400000),
        ticketPrice: '40.00',
        availableSeats: 20,
      },
    });

    await expect(
      prisma.booking.create({
        data: {
          userId: randomUUID(),
          eventId: event.id,
          tickets: 2,
          totalPrice: '80.00',
          status: BookingStatus.CONFIRMED,
        },
      })
    ).rejects.toThrow();
  });

  it('DB-012: Booking must reference a valid event', async () => {
    const user = await prisma.user.create({
      data: {
        name: 'Booking Event FK User',
        email: 'bk-event-fk@example.com',
        passwordHash: 'hash',
        roleId: customerRoleId,
      },
    });

    await expect(
      prisma.booking.create({
        data: {
          userId: user.id,
          eventId: randomUUID(),
          tickets: 1,
          totalPrice: '40.00',
          status: BookingStatus.CONFIRMED,
        },
      })
    ).rejects.toThrow();
  });

  it('DB-013: Booking tickets must be at least one (CHECK constraint)', async () => {
    const user = await prisma.user.create({
      data: {
        name: 'Zero Ticket User',
        email: 'zero-tkt@example.com',
        passwordHash: 'hash',
        roleId: customerRoleId,
      },
    });
    const event = await prisma.event.create({
      data: {
        eventCode: 'EVT-ZERO-TKT',
        name: 'Zero Ticket Event',
        venue: 'Hall',
        category: EventCategory.CONCERT,
        startsAt: new Date(Date.now() + 86400000),
        ticketPrice: '30.00',
        availableSeats: 20,
      },
    });

    await expect(
      prisma.booking.create({
        data: {
          userId: user.id,
          eventId: event.id,
          tickets: 0,
          totalPrice: '0.00',
          status: BookingStatus.CONFIRMED,
        },
      })
    ).rejects.toThrow();
  });

  it('DB-014: Negative booking total price is rejected by PostgreSQL CHECK constraint', async () => {
    const user = await prisma.user.create({
      data: {
        name: 'Neg Total User',
        email: 'neg-total@example.com',
        passwordHash: 'hash',
        roleId: customerRoleId,
      },
    });
    const event = await prisma.event.create({
      data: {
        eventCode: 'EVT-NEG-TOTAL',
        name: 'Neg Total Event',
        venue: 'Hall',
        category: EventCategory.CONFERENCE,
        startsAt: new Date(Date.now() + 86400000),
        ticketPrice: '30.00',
        availableSeats: 20,
      },
    });

    await expect(
      prisma.booking.create({
        data: {
          userId: user.id,
          eventId: event.id,
          tickets: 1,
          totalPrice: '-10.00',
          status: BookingStatus.CONFIRMED,
        },
      })
    ).rejects.toThrow();
  });

  it('DB-015: Booking status must use a valid enum value', async () => {
    const user = await prisma.user.create({
      data: {
        name: 'Enum User',
        email: 'enum-user@example.com',
        passwordHash: 'hash',
        roleId: customerRoleId,
      },
    });
    const event = await prisma.event.create({
      data: {
        eventCode: 'EVT-ENUM',
        name: 'Enum Event',
        venue: 'Hall',
        category: EventCategory.SPORTS,
        startsAt: new Date(Date.now() + 86400000),
        ticketPrice: '20.00',
        availableSeats: 20,
      },
    });

    await expect(
      prisma.$executeRaw`
        INSERT INTO "bookings" ("id", "userId", "eventId", "tickets", "totalPrice", "status")
        VALUES (${randomUUID()}::uuid, ${user.id}::uuid, ${event.id}::uuid, 1, 20.00, 'PENDING'::"BookingStatus")
      `
    ).rejects.toThrow();
  });

  it('DB-016: Historical booking deletion restrictions prevent deleting user or event with bookings', async () => {
    const user = await prisma.user.create({
      data: {
        name: 'History User',
        email: 'history@example.com',
        passwordHash: 'hash',
        roleId: customerRoleId,
      },
    });
    const event = await prisma.event.create({
      data: {
        eventCode: 'EVT-HIST',
        name: 'History Event',
        venue: 'Hall',
        category: EventCategory.THEATRE,
        startsAt: new Date(Date.now() + 86400000),
        ticketPrice: '50.00',
        availableSeats: 10,
      },
    });

    await prisma.booking.create({
      data: {
        userId: user.id,
        eventId: event.id,
        tickets: 2,
        totalPrice: '100.00',
        status: BookingStatus.CONFIRMED,
      },
    });

    await expect(prisma.user.delete({ where: { id: user.id } })).rejects.toThrow();
    await expect(prisma.event.delete({ where: { id: event.id } })).rejects.toThrow();
  });
});
