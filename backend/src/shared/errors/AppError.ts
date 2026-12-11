export interface ErrorDetail {
  field?: string;
  message: string;
}

export class AppError extends Error {
  public readonly statusCode: number;
  public readonly code: string;
  public readonly details?: ErrorDetail[];
  public readonly requiredPermission?: string;

  constructor(options: {
    statusCode: number;
    code: string;
    message: string;
    details?: ErrorDetail[];
    requiredPermission?: string;
  }) {
    super(options.message);
    this.name = 'AppError';
    this.statusCode = options.statusCode;
    this.code = options.code;
    this.details = options.details;
    this.requiredPermission = options.requiredPermission;
  }
}

