import { z } from 'zod';

export class HttpError extends Error {
  constructor(status, code, details) {
    super(code);
    Object.assign(this, { status, code, details });
  }
}

export const id = z.coerce.number().int().positive().max(Number.MAX_SAFE_INTEGER);

export function parse(schema, value) {
  const result = schema.safeParse(value);
  if (!result.success) throw new HttpError(400, 'invalid_body');
  return result.data;
}
