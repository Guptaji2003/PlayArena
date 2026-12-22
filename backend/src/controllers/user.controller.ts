import { Request, Response } from 'express';
import { Role } from '@prisma/client';
import { z } from 'zod';
import { passwordPolicySchema } from './auth.controller';
import {
  getUserProfile,
  listUsersForAdmin,
  updateUserProfile,
} from '../services/user.service';
import { AppError } from '../utils/appError';
import { asyncHandler } from '../utils/asyncHandler';
import { parseWithSchema, uuidParamSchema } from '../utils/validate';

const updateMeSchema = z
  .object({
    name: z
      .string()
      .trim()
      .min(2, 'Name must be at least 2 characters long')
      .max(100, 'Name must not exceed 100 characters')
      .optional(),
    email: z
      .string()
      .trim()
      .email('Please provide a valid email address')
      .max(255, 'Email must not exceed 255 characters')
      .optional(),
    currentPassword: z.string().min(1).optional(),
    newPassword: passwordPolicySchema.optional(),
  })
  .strict();

const listUsersQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(20),
  search: z.string().trim().optional(),
  role: z.nativeEnum(Role).optional(),
});

export const getMe = asyncHandler(async (req: Request, res: Response) => {
  if (!req.user) {
    throw new AppError(401, 'Authentication required.', 'UNAUTHORIZED');
  }

  const user = await getUserProfile(req.user.id);
  res.status(200).json({
    success: true,
    data: { user },
  });
});

export const updateMe = asyncHandler(async (req: Request, res: Response) => {
  if (!req.user) {
    throw new AppError(401, 'Authentication required.', 'UNAUTHORIZED');
  }

  if (req.body && typeof req.body === 'object' && 'role' in req.body) {
    throw new AppError(
      403,
      'User role cannot be changed through the profile API.',
      'ROLE_UPDATE_FORBIDDEN'
    );
  }

  const input = parseWithSchema(updateMeSchema, req.body);
  const user = await updateUserProfile(req.user.id, input);

  res.status(200).json({
    success: true,
    message: 'Profile updated successfully.',
    data: { user },
  });
});

export const adminListUsers = asyncHandler(async (req: Request, res: Response) => {
  const query = parseWithSchema(listUsersQuerySchema, req.query, 'Invalid query parameters');
  const result = await listUsersForAdmin(query);

  res.status(200).json({
    success: true,
    data: result,
  });
});

export const adminGetUser = asyncHandler(async (req: Request, res: Response) => {
  const userId = parseWithSchema(uuidParamSchema, req.params.userId, 'Invalid user ID');
  const user = await getUserProfile(userId);

  res.status(200).json({
    success: true,
    data: { user },
  });
});

