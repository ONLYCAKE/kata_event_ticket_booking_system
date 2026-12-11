import { NextFunction, Request, Response } from 'express';
import {
  getCustomerAuditLogs,
  getCustomerBookings,
  getCustomerDetails,
  getCustomerTickets,
  listCustomers,
  resendCustomerVerification,
  updateCustomerStatus,
} from './customers.service';
import {
  CustomerHistoryQuery,
  ListCustomersQuery,
  UpdateCustomerStatusInput,
} from './customers.validation';

export async function listCustomersHandler(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const result = await listCustomers(req.query as unknown as ListCustomersQuery);
    res.status(200).json({
      success: true,
      message: 'Customers retrieved successfully',
      data: result,
    });
  } catch (error) {
    next(error);
  }
}

export async function getCustomerDetailsHandler(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const result = await getCustomerDetails(req.params.id as string);
    res.status(200).json({
      success: true,
      message: 'Customer details retrieved successfully',
      data: result,
    });
  } catch (error) {
    next(error);
  }
}

export async function getCustomerBookingsHandler(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const result = await getCustomerBookings(
      req.params.id as string,
      req.query as unknown as CustomerHistoryQuery
    );
    res.status(200).json({
      success: true,
      message: 'Customer bookings retrieved successfully',
      data: result,
    });
  } catch (error) {
    next(error);
  }
}

export async function getCustomerTicketsHandler(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const result = await getCustomerTickets(
      req.params.id as string,
      req.query as unknown as CustomerHistoryQuery
    );
    res.status(200).json({
      success: true,
      message: 'Customer tickets retrieved successfully',
      data: result,
    });
  } catch (error) {
    next(error);
  }
}

export async function updateCustomerStatusHandler(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const body = req.body as UpdateCustomerStatusInput;
    const result = await updateCustomerStatus({
      customerId: req.params.id as string,
      adminUserId: req.user!.id,
      status: body.status,
      reason: body.reason,
    });
    res.status(200).json({
      success: true,
      message:
        body.status === 'SUSPENDED'
          ? 'Customer account suspended successfully'
          : 'Customer account activated successfully',
      data: result,
    });
  } catch (error) {
    next(error);
  }
}

export async function resendCustomerVerificationHandler(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const result = await resendCustomerVerification({
      customerId: req.params.id as string,
      adminUserId: req.user!.id,
    });
    res.status(200).json({
      success: true,
      message: result.message,
      data: result,
    });
  } catch (error) {
    next(error);
  }
}

export async function getCustomerAuditLogsHandler(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const result = await getCustomerAuditLogs(
      req.params.id as string,
      req.query as unknown as CustomerHistoryQuery
    );
    res.status(200).json({
      success: true,
      message: 'Customer audit logs retrieved successfully',
      data: result,
    });
  } catch (error) {
    next(error);
  }
}
