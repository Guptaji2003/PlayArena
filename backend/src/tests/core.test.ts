import test from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import jwt from 'jsonwebtoken';
import { Role } from '@prisma/client';

process.env.NODE_ENV = 'test';
process.env.DATABASE_URL =
  process.env.DATABASE_URL || 'postgresql://postgres:test@localhost:5432/playarena_test';
process.env.JWT_SECRET =
  process.env.JWT_SECRET || 'test-jwt-secret-key-at-least-32-characters';

import { createApp } from '../app';
import { authorizeRoles } from '../middleware/auth';
import { validateTournamentDates } from '../services/tournament.service';
import { AppError } from '../utils/appError';

function requestJson(
  server: http.Server,
  method: string,
  path: string,
  headers: Record<string, string> = {},
  body?: unknown
): Promise<{ status: number; body: Record<string, unknown> }> {
  return new Promise((resolve, reject) => {
    const address = server.address();
    if (!address || typeof address === 'string') {
      reject(new Error('Server address unavailable'));
      return;
    }

    const payload = body !== undefined ? JSON.stringify(body) : undefined;
    const req = http.request(
      {
        hostname: '127.0.0.1',
        port: address.port,
        path,
        method,
        headers: {
          ...(payload ? { 'Content-Type': 'application/json' } : {}),
          ...headers,
        },
      },
      (res) => {
        const chunks: Buffer[] = [];
        res.on('data', (chunk) => chunks.push(chunk));
        res.on('end', () => {
          const text = Buffer.concat(chunks).toString('utf8');
          resolve({
            status: res.statusCode || 500,
            body: text ? JSON.parse(text) : {},
          });
        });
      }
    );

    req.on('error', reject);
    if (payload) {
      req.write(payload);
    }
    req.end();
  });
}

test('validateTournamentDates accepts consistent dates', () => {
  assert.doesNotThrow(() => {
    validateTournamentDates({
      registrationStartDate: new Date('2027-01-01T00:00:00Z'),
      registrationEndDate: new Date('2027-01-10T00:00:00Z'),
      startDate: new Date('2027-01-15T09:00:00Z'),
      endDate: new Date('2027-01-17T18:00:00Z'),
    });
  });
});

test('validateTournamentDates rejects invalid date combinations', () => {
  assert.throws(
    () =>
      validateTournamentDates({
        registrationStartDate: new Date('2027-01-12T00:00:00Z'),
        registrationEndDate: new Date('2027-01-10T00:00:00Z'),
        startDate: new Date('2027-01-15T09:00:00Z'),
        endDate: new Date('2027-01-17T18:00:00Z'),
      }),
    (err: unknown) => err instanceof AppError && err.statusCode === 400
  );

  assert.throws(
    () =>
      validateTournamentDates({
        registrationStartDate: new Date('2027-01-01T00:00:00Z'),
        registrationEndDate: new Date('2027-01-16T00:00:00Z'),
        startDate: new Date('2027-01-15T09:00:00Z'),
        endDate: new Date('2027-01-17T18:00:00Z'),
      }),
    (err: unknown) => err instanceof AppError && err.statusCode === 400
  );

  assert.throws(
    () =>
      validateTournamentDates({
        registrationStartDate: new Date('2027-01-01T00:00:00Z'),
        registrationEndDate: new Date('2027-01-10T00:00:00Z'),
        startDate: new Date('2027-01-18T09:00:00Z'),
        endDate: new Date('2027-01-17T18:00:00Z'),
      }),
    (err: unknown) => err instanceof AppError && err.statusCode === 400
  );
});

test('authorizeRoles rejects disallowed roles with 403', () => {
  const middleware = authorizeRoles(Role.ORGANIZER, Role.ADMIN);
  let capturedError: unknown = null;

  middleware(
    {
      user: {
        id: '11111111-1111-1111-1111-111111111111',
        name: 'Player One',
        email: 'player@example.com',
        role: Role.PLAYER,
        createdAt: new Date(),
        updatedAt: new Date(),
      },
    } as never,
    {} as never,
    (err?: unknown) => {
      capturedError = err;
    }
  );

  assert.ok(capturedError instanceof AppError);
  assert.equal(capturedError.statusCode, 403);
});

test('HTTP server enforces JWT auth, validation, and 404 handling', async () => {
  const app = createApp();
  const server = app.listen(0);

  try {
    const missingToken = await requestJson(server, 'GET', '/api/auth/me');
    assert.equal(missingToken.status, 401);

    const invalidToken = await requestJson(server, 'GET', '/api/auth/me', {
      Authorization: 'Bearer invalid.jwt.token',
    });
    assert.equal(invalidToken.status, 401);

    const expiredToken = jwt.sign(
      { sub: '11111111-1111-1111-1111-111111111111', role: 'PLAYER', email: 'a@b.com' },
      process.env.JWT_SECRET!,
      { expiresIn: -10 }
    );
    const expiredRes = await requestJson(server, 'GET', '/api/users/me', {
      Authorization: `Bearer ${expiredToken}`,
    });
    assert.equal(expiredRes.status, 401);

    const invalidRegisterBody = await requestJson(server, 'POST', '/api/auth/register', {}, {
      name: 'A',
      email: 'not-an-email',
      password: 'weak',
    });
    assert.equal(invalidRegisterBody.status, 400);

    const notFound = await requestJson(server, 'GET', '/api/does-not-exist');
    assert.equal(notFound.status, 404);
  } finally {
    await new Promise<void>((resolve) => server.close(() => resolve()));
  }
});

