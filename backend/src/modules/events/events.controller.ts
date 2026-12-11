import { NextFunction, Request, Response } from 'express';
import {
  addSeatsToEvent,
  createEvent,
  deleteEvent,
  getEventById,
  getUpcomingEvents,
  searchEvents,
  updateEvent,
} from './events.service';
import { CreateEventInput, EventSearchFilters, UpdateEventInput } from './events.types';
import { AddSeatsInput } from './events.validation';

export async function createEventHandler(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const event = await createEvent(req.body as CreateEventInput);
    res.status(201).json({
      success: true,
      message: 'Event created successfully',
      data: { event },
    });
  } catch (err) {
    next(err);
  }
}

export async function getUpcomingEventsHandler(
  _req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const query = res.locals.validatedQuery as {
      page: number;
      limit: number;
      sortBy: 'startsAt' | 'ticketPrice' | 'name';
      sortOrder: 'asc' | 'desc';
    };
    const result = await getUpcomingEvents(query);
    res.status(200).json({
      success: true,
      message: 'Events retrieved successfully',
      data: result.events,
      meta: result.meta,
    });
  } catch (err) {
    next(err);
  }
}

export async function searchEventsHandler(
  _req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const filters = res.locals.validatedQuery as EventSearchFilters;
    const result = await searchEvents(filters);
    res.status(200).json({
      success: true,
      message: 'Search results retrieved successfully',
      data: result.events,
      meta: result.meta,
    });
  } catch (err) {
    next(err);
  }
}

export async function getEventByIdHandler(
  _req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const { id } = res.locals.validatedParams as { id: string };
    const event = await getEventById(id);
    res.status(200).json({
      success: true,
      message: 'Event retrieved successfully',
      data: { event },
    });
  } catch (err) {
    next(err);
  }
}

export async function updateEventHandler(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const { id } = res.locals.validatedParams as { id: string };
    const event = await updateEvent(id, req.body as UpdateEventInput);
    res.status(200).json({
      success: true,
      message: 'Event updated successfully',
      data: { event },
    });
  } catch (err) {
    next(err);
  }
}

export async function deleteEventHandler(
  _req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const { id } = res.locals.validatedParams as { id: string };
    await deleteEvent(id);
    res.status(200).json({
      success: true,
      message: 'Event deleted successfully',
      data: null,
    });
  } catch (err) {
    next(err);
  }
}

export async function addSeatsHandler(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const { id } = res.locals.validatedParams as { id: string };
    const { seats } = req.body as AddSeatsInput;
    const event = await addSeatsToEvent(id, seats);
    res.status(200).json({
      success: true,
      message: 'Seats added successfully.',
      data: { event },
    });
  } catch (err) {
    next(err);
  }
}
