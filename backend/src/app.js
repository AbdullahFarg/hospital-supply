import cors from 'cors';
import express from 'express';
import { HttpError } from './http.js';
import { authRouter } from './routes/auth.js';
import { dashboardRouter } from './routes/dashboard.js';
import { itemsRouter } from './routes/items.js';
import { requestsRouter } from './routes/requests.js';
import { usersRouter } from './routes/users.js';

export const app = express();

// Needed by the web build only; native apps ignore CORS. Auth is a bearer token,
// not a cookie. Set CORS_ORIGIN to the web app's address in production.
app.use(cors({ origin: process.env.CORS_ORIGIN || '*' }));
app.use(express.json({ limit: '100kb' }));
app.get('/health', (req, res) => res.json({ ok: true }));
app.use('/auth', authRouter);
app.use('/dashboard', dashboardRouter);
app.use('/items', itemsRouter);
app.use('/requests', requestsRouter);
app.use('/users', usersRouter);

app.use((req, res) => res.status(404).json({ error: 'not_found' }));

app.use((err, req, res, next) => {
  if (err instanceof HttpError) {
    return res.status(err.status).json({ error: err.code, ...err.details });
  }
  if (err.type === 'entity.parse.failed') return res.status(400).json({ error: 'invalid_json' });
  console.error(err);
  res.status(500).json({ error: 'internal_error' });
});
