import { NextFunction, Request, Response } from 'express';
import { AppError } from '../../shared/errors/AppError';
import { checkInTicketToken, getMyTicketById, getMyTickets, verifyTicketToken } from './tickets.service';

export async function getMyTicketsHandler(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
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

  try {
    const tickets = await getMyTickets(req.user.id);
    res.status(200).json({
      success: true,
      message: 'Tickets retrieved successfully',
      data: { tickets },
    });
  } catch (err) {
    next(err);
  }
}

export async function getMyTicketByIdHandler(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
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

  try {
    const ticket = await getMyTicketById({
      userId: req.user.id,
      ticketId: String(req.params.id),
    });
    res.status(200).json({
      success: true,
      message: 'Ticket retrieved successfully',
      data: { ticket },
    });
  } catch (err) {
    next(err);
  }
}

export async function verifyTicketHandler(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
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

  try {
    const { token, eventId } = req.body as { token: string; eventId: string };
    const result = await verifyTicketToken({ token, eventId });
    res.status(200).json({
      success: true,
      message: result.message,
      data: result,
    });
  } catch (err) {
    next(err);
  }
}

export async function checkInTicketHandler(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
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

  try {
    const { token, eventId } = req.body as { token: string; eventId: string };
    const result = await checkInTicketToken({
      token,
      eventId,
      adminUserId: req.user.id,
    });
    res.status(200).json({
      success: true,
      message: result.message,
      data: result,
    });
  } catch (err) {
    next(err);
  }
}

