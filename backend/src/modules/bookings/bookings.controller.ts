import { NextFunction, Request, Response } from 'express';
import { AppError } from '../../shared/errors/AppError';
import { bookEventTickets } from './bookings.service';
import { BookTicketsInput } from './bookings.validation';

export async function bookTicketsHandler(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    if (!req.user) {
      next(
        new AppError({
          statusCode: 401,
          code: 'UNAUTHORIZED',
          message: 'Authentication is required.',
        })
      );
      return;
    }

    const { id: eventId } = res.locals.validatedParams as { id: string };
    const { tickets } = req.body as BookTicketsInput;

    const result = await bookEventTickets({
      userId: req.user.id,
      eventId,
      tickets,
    });

    res.status(201).json({
      success: true,
      message: 'Tickets booked successfully.',
      data: result,
    });
  } catch (err) {
    next(err);
  }
}

