import bcrypt from 'bcrypt';
import { randomUUID } from 'crypto';
import { signAccessToken } from '../../config/jwt';
import { AppError } from '../../shared/errors/AppError';
import { prisma } from '../../shared/prisma';
import { AuthenticatedUser } from '../../shared/types/auth.types';
import { loadUserWithPermissions } from '../rbac/permission.service';
import { LoginInput, RegisterInput } from './auth.validation';

const SALT_ROUNDS = 12;
const CUSTOMER_ROLE_NAME = 'CUSTOMER';

export interface RegisteredUserDto {
  id: string;
  name: string;
  email: string;
  role: string;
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

  const createdUser = await prisma.user.create({
    data: {
      name: input.name,
      email: input.email,
      passwordHash,
      roleId: customerRole.id,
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

  return {
    id: createdUser.id,
    name: createdUser.name,
    email: createdUser.email,
    role: createdUser.role.name,
  };
}

export async function loginUser(input: LoginInput): Promise<LoginResult> {
  const user = await prisma.user.findUnique({
    where: { email: input.email },
    select: {
      id: true,
      passwordHash: true,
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

