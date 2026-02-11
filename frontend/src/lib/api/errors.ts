/**
 * Structured error types for API operations
 * Makes error handling type-safe and consistent
 */

export type ErrorContext = Record<string, any>;

/**
 * Base class for all API errors
 */
export class ApiError extends Error {
  public readonly status?: number;
  public readonly statusText?: string;
  public readonly data?: any;
  public readonly context?: ErrorContext;

  constructor(message: string, context?: {
    status?: number;
    statusText?: string;
    data?: any;
    [key: string]: any;
  }) {
    super(message);
    this.name = 'ApiError';
    this.status = context?.status;
    this.statusText = context?.statusText;
    this.data = context?.data;
    this.context = context;

    // Maintain proper prototype chain
    Object.setPrototypeOf(this, ApiError.prototype);
  }

  /**
   * Check if this is an auth error (401 Unauthorized)
   */
  isAuthError(): boolean {
    return this.status === 401;
  }

  /**
   * Check if this is a permission error (403 Forbidden)
   */
  isPermissionError(): boolean {
    return this.status === 403;
  }

  /**
   * Check if this is a client error (4xx)
   */
  isClientError(): boolean {
    return this.status ? this.status >= 400 && this.status < 500 : false;
  }

  /**
   * Check if this is a server error (5xx)
   */
  isServerError(): boolean {
    return this.status ? this.status >= 500 : false;
  }

  /**
   * Check if we should retry this error
   */
  isRetryable(): boolean {
    // Don't retry client errors (except 408 & 429)
    if (this.isClientError()) {
      return this.status === 408 || this.status === 429;
    }
    // Retry server errors
    return this.isServerError();
  }

  toJSON() {
    return {
      name: this.name,
      message: this.message,
      status: this.status,
      statusText: this.statusText,
      data: this.data,
    };
  }
}

/**
 * Network-level errors (timeout, connection refused, etc.)
 */
export class NetworkError extends Error {
  public readonly timeout?: number;
  public readonly originalError?: Error;

  constructor(message: string, context?: {
    timeout?: number;
    originalError?: Error;
    [key: string]: any;
  }) {
    super(message);
    this.name = 'NetworkError';
    this.timeout = context?.timeout;
    this.originalError = context?.originalError;
    Object.setPrototypeOf(this, NetworkError.prototype);
  }

  isTimeout(): boolean {
    return this.timeout !== undefined;
  }

  toJSON() {
    return {
      name: this.name,
      message: this.message,
      timeout: this.timeout,
    };
  }
}

/**
 * Response validation errors (e.g., failed JSON parsing)
 */
export class ValidationError extends Error {
  public readonly originalError?: Error;

  constructor(message: string, context?: {
    originalError?: Error;
    [key: string]: any;
  }) {
    super(message);
    this.name = 'ValidationError';
    this.originalError = context?.originalError;
    Object.setPrototypeOf(this, ValidationError.prototype);
  }

  toJSON() {
    return {
      name: this.name,
      message: this.message,
    };
  }
}

/**
 * Supabase-specific errors
 */
export class SupabaseError extends ApiError {
  public readonly code?: string;

  constructor(message: string, context?: {
    code?: string;
    status?: number;
    statusText?: string;
    data?: any;
    [key: string]: any;
  }) {
    super(message, context);
    this.name = 'SupabaseError';
    this.code = context?.code;
    Object.setPrototypeOf(this, SupabaseError.prototype);
  }

  /**
   * Check if this is a unique constraint error
   */
  isUniqueConstraintError(): boolean {
    return this.code === '23505' || this.data?.code === '23505';
  }

  /**
   * Check if this is a foreign key error
   */
  isForeignKeyError(): boolean {
    return this.code === '23503' || this.data?.code === '23503';
  }

  toJSON() {
    return {
      ...super.toJSON(),
      code: this.code,
    };
  }
}

/**
 * Type guards for error handling
 */
export function isApiError(error: unknown): error is ApiError {
  return error instanceof ApiError;
}

export function isNetworkError(error: unknown): error is NetworkError {
  return error instanceof NetworkError;
}

export function isValidationError(error: unknown): error is ValidationError {
  return error instanceof ValidationError;
}

export function isSupabaseError(error: unknown): error is SupabaseError {
  return error instanceof SupabaseError;
}
