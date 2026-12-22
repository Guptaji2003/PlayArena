import { z, ZodSchema } from 'zod';
import { AppError } from './appError';

export function parseWithSchema<T extends ZodSchema>(
  schema: T,
  data: unknown,
  message = 'Validation failed'
): z.infer<T> {
  const result = schema.safeParse(data);
  if (!result.success) {
    const details = result.error.errors.map((issue) => ({
      field: issue.path.join('.'),
      message: issue.message,
    }));
    throw new AppError(400, message, 'VALIDATION_ERROR', details);
  }
  return result.data;
}

export const uuidParamSchema = z.string().uuid('Invalid UUID format');

