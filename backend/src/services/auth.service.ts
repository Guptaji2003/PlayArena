import bcrypt from 'bcrypt';
import jwt from 'jsonwebtoken';
import { Role } from '@prisma/client';
import { getEnv } from '../config/env';
import { prisma } from '../lib/prisma';
import { JwtPayloadData } from '../types/auth';
import { AppError } from '../utils/appError';

export const publicUserSelect = {
  id: true,
  name: true,
  email: true,
  role: true,
  createdAt: true,
  updatedAt: true,
} as const;

export interface RegisterInput {
  name: string;
  email: string;
  password: string;
  role: Role;
}

export interface LoginInput {
  email: string;
  password: string;
}

function signAccessToken(payload: JwtPayloadData): string {
  const env = getEnv();
  return jwt.sign(payload, env.jwtSecret, {
    expiresIn: env.jwtExpiresIn as jwt.SignOptions['expiresIn'],
  });
}

export async function registerUser(input: RegisterInput) {
  if (input.role === Role.ADMIN) {
    throw new AppError(
      403,
      'Public registration is not permitted for ADMIN accounts.',
      'FORBIDDEN_ROLE'
    );
  }

  const normalizedEmail = input.email.trim().toLowerCase();
  const existing = await prisma.user.findUnique({
    where: { email: normalizedEmail },
    select: { id: true },
  });

  if (existing) {
    throw new AppError(
      409,
      'An account with this email address already exists.',
      'EMAIL_EXISTS'
    );
  }

  const env = getEnv();
  const hashedPassword = await bcrypt.hash(input.password, env.bcryptSaltRounds);

  const user = await prisma.user.create({
    data: {
      name: input.name.trim(),
      email: normalizedEmail,
      password: hashedPassword,
      role: input.role,
    },
    select: publicUserSelect,
  });

  const token = signAccessToken({
    sub: user.id,
    role: user.role,
    email: user.email,
  });

  return { user, token };
}

export async function loginUser(input: LoginInput) {
  const normalizedEmail = input.email.trim().toLowerCase();
  const userWithPassword = await prisma.user.findUnique({
    where: { email: normalizedEmail },
    select: {
      ...publicUserSelect,
      password: true,
    },
  });

  if (!userWithPassword) {
    throw new AppError(401, 'Invalid email or password.', 'INVALID_CREDENTIALS');
  }

  const passwordValid = await bcrypt.compare(input.password, userWithPassword.password);
  if (!passwordValid) {
    throw new AppError(401, 'Invalid email or password.', 'INVALID_CREDENTIALS');
  }

  const { password: _password, ...user } = userWithPassword;

  const token = signAccessToken({
    sub: user.id,
    role: user.role,
    email: user.email,
  });

  return { user, token };
}

