import { Request, Response } from 'express';
import { z } from 'zod';
import {
  addTeamMember,
  createTeam,
  deleteTeam,
  getTeamById,
  listMyTeams,
  listTeams,
  removeTeamMember,
  transferTeamCaptain,
  updateTeam,
} from '../services/team.service';
import { AppError } from '../utils/appError';
import { asyncHandler } from '../utils/asyncHandler';
import { parseWithSchema, uuidParamSchema } from '../utils/validate';

const createTeamSchema = z.object({
  name: z.string().trim().min(2, 'Team name must be at least 2 characters').max(100),
  description: z.string().trim().max(500).optional(),
});

const updateTeamSchema = z.object({
  name: z.string().trim().min(2, 'Team name must be at least 2 characters').max(100).optional(),
  description: z.string().trim().max(500).nullable().optional(),
});

const listTeamsQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(20),
  search: z.string().trim().optional(),
});

const addMemberSchema = z
  .object({
    playerId: z.string().uuid('Invalid playerId UUID').optional(),
    email: z.string().trim().email('Invalid email address').optional(),
  })
  .refine((data) => Boolean(data.playerId || data.email), {
    message: 'Either playerId or email must be provided',
  });

const transferCaptainSchema = z.object({
  newCaptainId: z.string().uuid('Invalid newCaptainId UUID'),
});

export const createTeamHandler = asyncHandler(async (req: Request, res: Response) => {
  if (!req.user) {
    throw new AppError(401, 'Authentication required.', 'UNAUTHORIZED');
  }

  const input = parseWithSchema(createTeamSchema, req.body);
  const team = await createTeam(req.user.id, input);

  res.status(201).json({
    success: true,
    message: 'Team created successfully.',
    data: { team },
  });
});

export const listTeamsHandler = asyncHandler(async (req: Request, res: Response) => {
  const query = parseWithSchema(listTeamsQuerySchema, req.query, 'Invalid query parameters');
  const result = await listTeams(query);

  res.status(200).json({
    success: true,
    data: result,
  });
});

export const listMyTeamsHandler = asyncHandler(async (req: Request, res: Response) => {
  if (!req.user) {
    throw new AppError(401, 'Authentication required.', 'UNAUTHORIZED');
  }

  const query = parseWithSchema(listTeamsQuerySchema, req.query, 'Invalid query parameters');
  const result = await listMyTeams(req.user.id, query);

  res.status(200).json({
    success: true,
    data: result,
  });
});

export const getTeamHandler = asyncHandler(async (req: Request, res: Response) => {
  const teamId = parseWithSchema(uuidParamSchema, req.params.teamId, 'Invalid team ID');
  const team = await getTeamById(teamId);

  res.status(200).json({
    success: true,
    data: { team },
  });
});

export const updateTeamHandler = asyncHandler(async (req: Request, res: Response) => {
  if (!req.user) {
    throw new AppError(401, 'Authentication required.', 'UNAUTHORIZED');
  }

  const teamId = parseWithSchema(uuidParamSchema, req.params.teamId, 'Invalid team ID');
  const input = parseWithSchema(updateTeamSchema, req.body);
  const team = await updateTeam(teamId, req.user.id, input);

  res.status(200).json({
    success: true,
    message: 'Team updated successfully.',
    data: { team },
  });
});

export const deleteTeamHandler = asyncHandler(async (req: Request, res: Response) => {
  if (!req.user) {
    throw new AppError(401, 'Authentication required.', 'UNAUTHORIZED');
  }

  const teamId = parseWithSchema(uuidParamSchema, req.params.teamId, 'Invalid team ID');
  await deleteTeam(teamId, req.user.id);

  res.status(200).json({
    success: true,
    message: 'Team deleted successfully.',
  });
});

export const addTeamMemberHandler = asyncHandler(async (req: Request, res: Response) => {
  if (!req.user) {
    throw new AppError(401, 'Authentication required.', 'UNAUTHORIZED');
  }

  const teamId = parseWithSchema(uuidParamSchema, req.params.teamId, 'Invalid team ID');
  const input = parseWithSchema(addMemberSchema, req.body);
  const team = await addTeamMember(teamId, req.user.id, input);

  res.status(201).json({
    success: true,
    message: 'Team member added successfully.',
    data: { team },
  });
});

export const removeTeamMemberHandler = asyncHandler(async (req: Request, res: Response) => {
  if (!req.user) {
    throw new AppError(401, 'Authentication required.', 'UNAUTHORIZED');
  }

  const teamId = parseWithSchema(uuidParamSchema, req.params.teamId, 'Invalid team ID');
  const playerId = parseWithSchema(uuidParamSchema, req.params.playerId, 'Invalid player ID');
  const team = await removeTeamMember(teamId, req.user.id, playerId);

  res.status(200).json({
    success: true,
    message: 'Team member removed successfully.',
    data: { team },
  });
});

export const transferTeamCaptainHandler = asyncHandler(async (req: Request, res: Response) => {
  if (!req.user) {
    throw new AppError(401, 'Authentication required.', 'UNAUTHORIZED');
  }

  const teamId = parseWithSchema(uuidParamSchema, req.params.teamId, 'Invalid team ID');
  const { newCaptainId } = parseWithSchema(transferCaptainSchema, req.body);
  const team = await transferTeamCaptain(teamId, req.user.id, newCaptainId);

  res.status(200).json({
    success: true,
    message: 'Team captaincy transferred successfully.',
    data: { team },
  });
});

