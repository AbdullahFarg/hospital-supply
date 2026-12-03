import pg from 'pg';

if (!process.env.DATABASE_URL) {
  throw new Error('DATABASE_URL is not set (copy backend/.env.example to backend/.env)');
}

export const pool = new pg.Pool({ connectionString: process.env.DATABASE_URL });
