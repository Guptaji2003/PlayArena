import { NextFunction, Request, Response } from 'express';
import jwt from 'jsonwebtoken';
import { Role } from '@prisma/client';
import { getEnv } from '../config/env';
import { prisma } from '../lib/prisma';
import { JwtPayloadData } from '../types/auth';
import { AppError } from '../utils/appError';

function extractBearerToken(req: Request): string | null {
  const authHeader = req.headers.authorization;
  if (!authHeader) {
    return null;
  }
  const [scheme, token] = authHeader.split(' ');
  if (scheme !== 'Bearer' || !token) {
    return null;
  }
  return token.trim();
}

async function resolveUserFromToken(token: string) {
  const env = getEnv();
  let decoded: JwtPayloadData;

  try {
    decoded = jwt.verify(token, env.jwtSecret) as JwtPayloadData;
  } catch (err) {
    if (err instanceof jwt.TokenExpiredError) {
      throw new AppError(401, 'Authentication token has expired.', 'TOKEN_EXPIRED');
    }
    throw new AppError(401, 'Invalid authentication token.', 'INVALID_TOKEN');
  }

  if (!decoded || typeof decoded.sub !== 'string') {
    throw new AppError(401, 'Invalid authentication token payload.', 'INVALID_TOKEN');
  }

  const user = await prisma.user.findUnique({
    where: { id: decoded.sub },
    select: {
      id: true,
      name: true,
      email: true,
      role: true,
      createdAt: true,
      updatedAt: true,
    },
  });

  if (!user) {
    throw new AppError(401, 'User account associated with token no longer exists.', 'UNAUTHORIZED');
  }

  return user;
}

export async function authenticate(
  req: Request,
  _res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const authHeader = req.headers.authorization;
    if (!authHeader) {
      throw new AppError(401, 'Authentication token is required.', 'UNAUTHORIZED');
    }

    const token = extractBearerToken(req);
    if (!token) {
      throw new AppError(
        401,
        'Authorization header must use Bearer token format.',
        'INVALID_TOKEN'
      );
    }

    req.user = await resolveUserFromToken(token);
    next();
  } catch (error) {
    next(error);
  }
}

export async function optionalAuthenticate(
  req: Request,
  _res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const authHeader = req.headers.authorization;
    if (!authHeader) {
      next();
      return;
    }

    const token = extractBearerToken(req);
    if (!token) {
      throw new AppError(
        401,
        'Authorization header must use Bearer token format.',
        'INVALID_TOKEN'
      );
    }

    req.user = await resolveUserFromToken(token);
    next();
  } catch (error) {
    next(error);
  }
}

export function authorizeRoles(...allowedRoles: Role[]) {
  return (req: Request, _res: Response, next: NextFunction): void => {
    if (!req.user) {
      next(new AppError(401, 'Authentication required.', 'UNAUTHORIZED'));
      return;
    }

    if (!allowedRoles.includes(req.user.role)) {
      next(
        new AppError(
          403,
          'You do not have permission to perform this action.',
          'FORBIDDEN'
        )
      );
      return;
    }

    next();
  };
}

