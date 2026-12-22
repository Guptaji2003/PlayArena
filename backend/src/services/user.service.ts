import bcrypt from 'bcrypt';
import { Prisma, Role } from '@prisma/client';
import { getEnv } from '../config/env';
import { prisma } from '../lib/prisma';
import { publicUserSelect } from './auth.service';
import { AppError } from '../utils/appError';

export interface UpdateProfileInput {
  name?: string;
  email?: string;
  currentPassword?: string;
  newPassword?: string;
}

export async function getUserProfile(userId: string) {
  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: publicUserSelect,
  });

  if (!user) {
    throw new AppError(404, 'User not found.', 'USER_NOT_FOUND');
  }

  return user;
}

export async function updateUserProfile(userId: string, input: UpdateProfileInput) {
  const existing = await prisma.user.findUnique({
    where: { id: userId },
    select: {
      ...publicUserSelect,
      password: true,
    },
  });

  if (!existing) {
    throw new AppError(404, 'User not found.', 'USER_NOT_FOUND');
  }

  const updateData: Prisma.UserUpdateInput = {};

  if (input.name !== undefined) {
    updateData.name = input.name.trim();
  }

  if (input.email !== undefined) {
    const normalizedEmail = input.email.trim().toLowerCase();
    if (normalizedEmail !== existing.email) {
      const emailTaken = await prisma.user.findUnique({
        where: { email: normalizedEmail },
        select: { id: true },
      });
      if (emailTaken) {
        throw new AppError(
          409,
          'An account with this email address already exists.',
          'EMAIL_EXISTS'
        );
      }
      updateData.email = normalizedEmail;
    }
  }

  if (input.newPassword !== undefined) {
    if (!input.currentPassword) {
      throw new AppError(
        400,
        'Current password is required to set a new password.',
        'CURRENT_PASSWORD_REQUIRED'
      );
    }
    const matches = await bcrypt.compare(input.currentPassword, existing.password);
    if (!matches) {
      throw new AppError(400, 'Current password is incorrect.', 'INVALID_CURRENT_PASSWORD');
    }
    const env = getEnv();
    updateData.password = await bcrypt.hash(input.newPassword, env.bcryptSaltRounds);
  }

  if (Object.keys(updateData).length === 0) {
    const { password: _password, ...user } = existing;
    return user;
  }

  return prisma.user.update({
    where: { id: userId },
    data: updateData,
    select: publicUserSelect,
  });
}

export interface AdminListUsersQuery {
  page: number;
  limit: number;
  search?: string;
  role?: Role;
}

export async function listUsersForAdmin(query: AdminListUsersQuery) {
  const where: Prisma.UserWhereInput = {};

  if (query.role) {
    where.role = query.role;
  }

  if (query.search) {
    where.OR = [
      { name: { contains: query.search, mode: 'insensitive' } },
      { email: { contains: query.search, mode: 'insensitive' } },
    ];
  }

  const skip = (query.page - 1) * query.limit;

  const [users, total] = await Promise.all([
    prisma.user.findMany({
      where,
      select: publicUserSelect,
      orderBy: { createdAt: 'desc' },
      skip,
      take: query.limit,
    }),
    prisma.user.count({ where }),
  ]);

  return {
    users,
    pagination: {
      page: query.page,
      limit: query.limit,
      total,
      totalPages: Math.ceil(total / query.limit) || 1,
    },
  };
}

