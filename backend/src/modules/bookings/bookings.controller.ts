import { NextFunction, Request, Response } from 'express';
import { AppError } from '../../shared/errors/AppError';
import { bookEventTickets, cancelBooking, getMyBookings } from './bookings.service';
import { BookTicketsInput, MyBookingsQuery } from './bookings.validation';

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

export async function getMyBookingsHandler(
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

    const query = res.locals.validatedQuery as MyBookingsQuery;
    const result = await getMyBookings({
      userId: req.user.id,
      page: query.page,
      limit: query.limit,
      status: query.status,
    });

    res.status(200).json({
      success: true,
      message: 'Your bookings retrieved successfully',
      data: result.bookings,
      meta: result.meta,
    });
  } catch (err) {
    next(err);
  }
}

export async function cancelBookingHandler(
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

    const { id: bookingId } = res.locals.validatedParams as { id: string };
    const result = await cancelBooking({
      userId: req.user.id,
      bookingId,
    });

    res.status(200).json({
      success: true,
      message: 'Booking cancelled successfully.',
      data: result,
    });
  } catch (err) {
    next(err);
  }
}
