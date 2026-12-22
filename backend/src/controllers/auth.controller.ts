import { Request, Response } from 'express';
import { Role } from '@prisma/client';
import { z } from 'zod';
import { loginUser, registerUser } from '../services/auth.service';
import { AppError } from '../utils/appError';
import { asyncHandler } from '../utils/asyncHandler';
import { parseWithSchema } from '../utils/validate';

export const passwordPolicySchema = z
  .string()
  .min(8, 'Password must be at least 8 characters long')
  .max(128, 'Password must not exceed 128 characters')
  .regex(/[A-Z]/, 'Password must contain at least one uppercase letter')
  .regex(/[a-z]/, 'Password must contain at least one lowercase letter')
  .regex(/[0-9]/, 'Password must contain at least one number');

const registerSchema = z.object({
  name: z
    .string({ required_error: 'Name is required' })
    .trim()
    .min(2, 'Name must be at least 2 characters long')
    .max(100, 'Name must not exceed 100 characters'),
  email: z
    .string({ required_error: 'Email is required' })
    .trim()
    .email('Please provide a valid email address')
    .max(255, 'Email must not exceed 255 characters'),
  password: passwordPolicySchema,
  role: z.nativeEnum(Role).optional().default(Role.PLAYER),
});

const loginSchema = z.object({
  email: z
    .string({ required_error: 'Email is required' })
    .trim()
    .email('Please provide a valid email address'),
  password: z
    .string({ required_error: 'Password is required' })
    .min(1, 'Password is required'),
});

export const register = asyncHandler(async (req: Request, res: Response) => {
  const input = parseWithSchema(registerSchema, req.body);
  const result = await registerUser(input);

  res.status(201).json({
    success: true,
    message: 'User registered successfully.',
    data: result,
  });
});

export const login = asyncHandler(async (req: Request, res: Response) => {
  const input = parseWithSchema(loginSchema, req.body);
  const result = await loginUser(input);

  res.status(200).json({
    success: true,
    message: 'Login successful.',
    data: result,
  });
});

export const getCurrentAuthUser = asyncHandler(async (req: Request, res: Response) => {
  if (!req.user) {
    throw new AppError(401, 'Authentication required.', 'UNAUTHORIZED');
  }

  res.status(200).json({
    success: true,
    data: { user: req.user },
  });
});

