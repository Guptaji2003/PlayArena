import { Request, Response } from 'express';
import { RegistrationStatus, RegistrationType } from '@prisma/client';
import { z } from 'zod';
import {
  cancelRegistration,
  getRegistrationById,
  listMyRegistrations,
  listTournamentRegistrations,
  registerForTournament,
} from '../services/registration.service';
import { AppError } from '../utils/appError';
import { asyncHandler } from '../utils/asyncHandler';
import { parseWithSchema, uuidParamSchema } from '../utils/validate';

const registerTournamentSchema = z.object({
  teamId: z.string().uuid('Invalid teamId UUID').optional(),
  registrationType: z.nativeEnum(RegistrationType).optional(),
});

const listRegistrationsQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(20),
  status: z.nativeEnum(RegistrationStatus).optional(),
});

export const registerForTournamentHandler = asyncHandler(
  async (req: Request, res: Response) => {
    if (!req.user) {
      throw new AppError(401, 'Authentication required.', 'UNAUTHORIZED');
    }

    const tournamentId = parseWithSchema(
      uuidParamSchema,
      req.params.tournamentId,
      'Invalid tournament ID'
    );
    const input = parseWithSchema(registerTournamentSchema, req.body ?? {});
    const registration = await registerForTournament(tournamentId, req.user.id, input);

    res.status(201).json({
      success: true,
      message: 'Tournament registration confirmed.',
      data: { registration },
    });
  }
);

export const listTournamentRegistrationsHandler = asyncHandler(
  async (req: Request, res: Response) => {
    if (!req.user) {
      throw new AppError(401, 'Authentication required.', 'UNAUTHORIZED');
    }

    const tournamentId = parseWithSchema(
      uuidParamSchema,
      req.params.tournamentId,
      'Invalid tournament ID'
    );
    const query = parseWithSchema(
      listRegistrationsQuerySchema,
      req.query,
      'Invalid query parameters'
    );
    const result = await listTournamentRegistrations(tournamentId, req.user, query);

    res.status(200).json({
      success: true,
      data: result,
    });
  }
);

export const listMyRegistrationsHandler = asyncHandler(
  async (req: Request, res: Response) => {
    if (!req.user) {
      throw new AppError(401, 'Authentication required.', 'UNAUTHORIZED');
    }

    const query = parseWithSchema(
      listRegistrationsQuerySchema,
      req.query,
      'Invalid query parameters'
    );
    const result = await listMyRegistrations(req.user.id, query);

    res.status(200).json({
      success: true,
      data: result,
    });
  }
);

export const getRegistrationHandler = asyncHandler(
  async (req: Request, res: Response) => {
    if (!req.user) {
      throw new AppError(401, 'Authentication required.', 'UNAUTHORIZED');
    }

    const registrationId = parseWithSchema(
      uuidParamSchema,
      req.params.registrationId,
      'Invalid registration ID'
    );
    const registration = await getRegistrationById(registrationId, req.user);

    res.status(200).json({
      success: true,
      data: { registration },
    });
  }
);

export const cancelRegistrationHandler = asyncHandler(
  async (req: Request, res: Response) => {
    if (!req.user) {
      throw new AppError(401, 'Authentication required.', 'UNAUTHORIZED');
    }

    const registrationId = parseWithSchema(
      uuidParamSchema,
      req.params.registrationId,
      'Invalid registration ID'
    );
    const registration = await cancelRegistration(registrationId, req.user);

    res.status(200).json({
      success: true,
      message: 'Registration cancelled successfully.',
      data: { registration },
    });
  }
);

