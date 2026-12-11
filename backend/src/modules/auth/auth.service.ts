import bcrypt from 'bcrypt';
import { createHash, randomBytes, randomUUID } from 'crypto';
import { env } from '../../config/env';
import { signAccessToken } from '../../config/jwt';
import { AppError } from '../../shared/errors/AppError';
import { prisma } from '../../shared/prisma';
import { AuthenticatedUser } from '../../shared/types/auth.types';
import { emailService } from '../email/email.service';
import { loadUserWithPermissions } from '../rbac/permission.service';
import { LoginInput, RegisterInput, UpdateProfileInput } from './auth.validation';

const SALT_ROUNDS = 12;
const CUSTOMER_ROLE_NAME = 'CUSTOMER';
const VERIFICATION_TOKEN_TTL_HOURS = 24;
const RESEND_COOLDOWN_MS = 60 * 1000;
const RESEND_MAX_PER_HOUR = 5;

function hashVerificationToken(rawToken: string): string {
  return createHash('sha256').update(rawToken).digest('hex');
}

function generateVerificationToken(): { rawToken: string; tokenHash: string; expiresAt: Date } {
  const rawToken = randomBytes(32).toString('base64url');
  const tokenHash = hashVerificationToken(rawToken);
  const expiresAt = new Date(Date.now() + VERIFICATION_TOKEN_TTL_HOURS * 60 * 60 * 1000);
  return { rawToken, tokenHash, expiresAt };
}

export interface RegisteredUserDto {
  id: string;
  name: string;
  email: string;
  role: string;
  emailVerifiedAt: null;
  requiresEmailVerification: true;
}

export interface LoginResult {
  user: AuthenticatedUser;
  accessToken: string;
  csrfToken: string;
}

export async function registerCustomer(input: RegisterInput): Promise<RegisteredUserDto> {
  const existingUser = await prisma.user.findUnique({
    where: { email: input.email },
    select: { id: true },
  });

  if (existingUser) {
    throw new AppError({
      statusCode: 409,
      code: 'CONFLICT',
      message: 'An account with this email already exists',
    });
  }

  const customerRole = await prisma.role.findUnique({
    where: { name: CUSTOMER_ROLE_NAME },
    select: { id: true, name: true },
  });

  if (!customerRole) {
    throw new AppError({
      statusCode: 500,
      code: 'INTERNAL_SERVER_ERROR',
      message: 'Customer role configuration is missing',
    });
  }

  const passwordHash = await bcrypt.hash(input.password, SALT_ROUNDS);
  const { rawToken, tokenHash, expiresAt } = generateVerificationToken();

  const createdUser = await prisma.$transaction(async (tx) => {
    const user = await tx.user.create({
      data: {
        name: input.name,
        email: input.email,
        passwordHash,
        roleId: customerRole.id,
        emailVerifiedAt: null,
      },
      select: {
        id: true,
        name: true,
        email: true,
        role: {
          select: {
            name: true,
          },
        },
      },
    });

    await tx.emailVerificationToken.create({
      data: {
        userId: user.id,
        tokenHash,
        expiresAt,
      },
    });

    await emailService.queueEmail(
      {
        recipient: user.email,
        subject: 'Verify your EventPulse email address',
        template: 'EMAIL_VERIFICATION',
        payload: {
          recipientName: user.name,
          verificationUrl: `${env.frontendUrl}/verify-email?token=${rawToken}`,
          expiresInHours: VERIFICATION_TOKEN_TTL_HOURS,
        },
      },
      tx
    );

    return user;
  });

  return {
    id: createdUser.id,
    name: createdUser.name,
    email: createdUser.email,
    role: createdUser.role.name,
    emailVerifiedAt: null,
    requiresEmailVerification: true,
  };
}

export async function loginUser(input: LoginInput): Promise<LoginResult> {
  const user = await prisma.user.findUnique({
    where: { email: input.email },
    select: {
      id: true,
      passwordHash: true,
      emailVerifiedAt: true,
      status: true,
    },
  });

  if (!user) {
    throw new AppError({
      statusCode: 401,
      code: 'UNAUTHORIZED',
      message: 'Invalid email or password',
    });
  }

  const isPasswordValid = await bcrypt.compare(input.password, user.passwordHash);
  if (!isPasswordValid) {
    throw new AppError({
      statusCode: 401,
      code: 'UNAUTHORIZED',
      message: 'Invalid email or password',
    });
  }

  if (user.status === 'SUSPENDED') {
    throw new AppError({
      statusCode: 403,
      code: 'ACCOUNT_SUSPENDED',
      message: 'Your account has been suspended. Please contact support.',
    });
  }

  if (!user.emailVerifiedAt) {
    throw new AppError({
      statusCode: 403,
      code: 'EMAIL_NOT_VERIFIED',
      message: 'Please verify your email address before logging in.',
    });
  }

  const userWithPermissions = await loadUserWithPermissions(user.id);
  if (!userWithPermissions) {
    throw new AppError({
      statusCode: 401,
      code: 'UNAUTHORIZED',
      message: 'Invalid email or password',
    });
  }

  const accessToken = signAccessToken(user.id);
  const csrfToken = randomUUID();

  return {
    user: userWithPermissions,
    accessToken,
    csrfToken,
  };
}

export async function updateCurrentUserProfile(
  userId: string,
  input: UpdateProfileInput
): Promise<AuthenticatedUser> {
  const existing = await prisma.user.findUnique({
    where: { id: userId },
    select: { id: true, email: true, passwordHash: true },
  });

  if (!existing) {
    throw new AppError({
      statusCode: 404,
      code: 'NOT_FOUND',
      message: 'User account not found',
    });
  }

  if (input.email && input.email !== existing.email) {
    const emailOwner = await prisma.user.findUnique({
      where: { email: input.email },
      select: { id: true },
    });
    if (emailOwner && emailOwner.id !== userId) {
      throw new AppError({
        statusCode: 409,
        code: 'CONFLICT',
        message: 'An account with this email already exists',
      });
    }
  }

  let nextPasswordHash: string | undefined;
  if (input.newPassword) {
    const isValid = await bcrypt.compare(input.currentPassword ?? '', existing.passwordHash);
    if (!isValid) {
      throw new AppError({
        statusCode: 401,
        code: 'UNAUTHORIZED',
        message: 'Current password is incorrect',
      });
    }
    nextPasswordHash = await bcrypt.hash(input.newPassword, SALT_ROUNDS);
  }

  await prisma.user.update({
    where: { id: userId },
    data: {
      name: input.name,
      ...(input.email ? { email: input.email } : {}),
      ...(nextPasswordHash ? { passwordHash: nextPasswordHash } : {}),
    },
  });

  const updated = await loadUserWithPermissions(userId);
  if (!updated) {
    throw new AppError({
      statusCode: 404,
      code: 'NOT_FOUND',
      message: 'User account not found',
    });
  }

  return updated;
}

export type VerifyEmailOutcome =
  | 'EMAIL_VERIFIED'
  | 'INVALID_TOKEN'
  | 'TOKEN_EXPIRED'
  | 'TOKEN_ALREADY_USED'
  | 'ALREADY_VERIFIED';

export interface VerifyEmailResult {
  outcome: VerifyEmailOutcome;
  message: string;
}

export async function verifyEmail(rawToken: string): Promise<VerifyEmailResult> {
  const tokenHash = hashVerificationToken(rawToken);
  const record = await prisma.emailVerificationToken.findUnique({
    where: { tokenHash },
    include: {
      user: {
        select: {
          id: true,
          emailVerifiedAt: true,
        },
      },
    },
  });

  if (!record) {
    throw new AppError({
      statusCode: 400,
      code: 'INVALID_TOKEN',
      message: 'Verification link is invalid.',
    });
  }

  if (record.user.emailVerifiedAt) {
    return {
      outcome: 'ALREADY_VERIFIED',
      message: 'Your email address is already verified. You can sign in.',
    };
  }

  if (record.usedAt) {
    throw new AppError({
      statusCode: 400,
      code: 'TOKEN_ALREADY_USED',
      message: 'This verification link has already been used.',
    });
  }

  if (record.expiresAt.getTime() < Date.now()) {
    throw new AppError({
      statusCode: 400,
      code: 'TOKEN_EXPIRED',
      message: 'This verification link has expired. Please request a new one.',
    });
  }

  const now = new Date();
  await prisma.$transaction(async (tx) => {
    await tx.user.update({
      where: { id: record.userId },
      data: { emailVerifiedAt: now },
    });

    await tx.emailVerificationToken.updateMany({
      where: {
        userId: record.userId,
        usedAt: null,
      },
      data: { usedAt: now },
    });
  });

  return {
    outcome: 'EMAIL_VERIFIED',
    message: 'Your email has been verified successfully. You can now sign in.',
  };
}

export async function resendVerificationEmail(email: string): Promise<{ message: string }> {
  const normalizedEmail = email.trim().toLowerCase();
  const safeResponse = {
    message: 'If an unverified account exists for this email, a verification link has been sent.',
  };

  const user = await prisma.user.findUnique({
    where: { email: normalizedEmail },
    select: {
      id: true,
      name: true,
      email: true,
      emailVerifiedAt: true,
    },
  });

  if (!user || user.emailVerifiedAt) {
    return safeResponse;
  }

  const oneHourAgo = new Date(Date.now() - 60 * 60 * 1000);
  const recentTokens = await prisma.emailVerificationToken.findMany({
    where: {
      userId: user.id,
      createdAt: { gte: oneHourAgo },
    },
    orderBy: { createdAt: 'desc' },
    select: { createdAt: true },
  });

  if (recentTokens.length >= RESEND_MAX_PER_HOUR) {
    throw new AppError({
      statusCode: 429,
      code: 'RATE_LIMITED',
      message: 'Too many verification email requests. Please try again later.',
    });
  }

  if (recentTokens[0] && Date.now() - recentTokens[0].createdAt.getTime() < RESEND_COOLDOWN_MS) {
    throw new AppError({
      statusCode: 429,
      code: 'RATE_LIMITED',
      message: 'Please wait at least 60 seconds before requesting another verification email.',
    });
  }

  const { rawToken, tokenHash, expiresAt } = generateVerificationToken();
  const now = new Date();

  await prisma.$transaction(async (tx) => {
    await tx.emailVerificationToken.updateMany({
      where: {
        userId: user.id,
        usedAt: null,
      },
      data: { usedAt: now },
    });

    await tx.emailVerificationToken.create({
      data: {
        userId: user.id,
        tokenHash,
        expiresAt,
      },
    });

    await emailService.queueEmail(
      {
        recipient: user.email,
        subject: 'Verify your EventPulse email address',
        template: 'EMAIL_VERIFICATION',
        payload: {
          recipientName: user.name,
          verificationUrl: `${env.frontendUrl}/verify-email?token=${rawToken}`,
          expiresInHours: VERIFICATION_TOKEN_TTL_HOURS,
        },
      },
      tx
    );
  });

  return safeResponse;
}
