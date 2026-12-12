import cookieParser from 'cookie-parser';
import cors from 'cors';
import express, { Request, Response } from 'express';
import helmet from 'helmet';
import { env } from './config/env';
import { errorHandler } from './middleware/error-handler';
import authRouter from './modules/auth/auth.routes';
import bookingsRouter from './modules/bookings/bookings.routes';
import eventsRouter from './modules/events/events.routes';
import customersRouter from './modules/customers/customers.routes';
import ticketsRouter from './modules/tickets/tickets.routes';

const app = express();
app.set('trust proxy', 1);

app.use(helmet());
app.use(
  cors({
    origin: env.frontendUrl,
    credentials: true,
  })
);
app.use(express.json({ limit: '10kb' }));
app.use(cookieParser());

app.get('/api/health', (_req: Request, res: Response) => {
  res.status(200).json({
    success: true,
    message: 'API is running',
    data: {
      status: 'healthy',
    },
  });
});

app.use('/api/auth', authRouter);
app.use('/api/events', eventsRouter);
app.use('/api/tickets', ticketsRouter);
app.use('/api/admin/customers', customersRouter);
app.use('/api', bookingsRouter);

app.use(errorHandler);

export default app;
