/**
 * Type-safe, composable fetch abstraction for REST APIs.
 * Handles common operations: JSON parsing, error classification,
 * auth header injection, request/response validation.
 */

import { publicEnv } from '../env';
import { ApiError, NetworkError, ValidationError } from './errors';

export interface RequestConfig {
  method?: 'GET' | 'POST' | 'PUT' | 'DELETE' | 'PATCH';
  headers?: Record<string, string>;
  body?: any;
  query?: Record<string, string | number | boolean>;
  timeout?: number;
  tags?: string[];
  revalidate?: number | false;
  cache?: RequestCache;
  // For Next.js RSC/Server Actions
  next?: {
    revalidate?: number | false;
    tags?: string[];
  };
}

export interface ApiClientOptions {
  baseUrl?: string;
  defaultHeaders?: Record<string, string>;
  timeout?: number;
  // Called before each request
  beforeRequest?: (config: RequestConfig) => RequestConfig;
  // Called on error
  onError?: (error: ApiError | NetworkError | ValidationError) => void;
}

/**
 * Create a typed API client for a specific domain
 */
export class ApiClient {
  private baseUrl: string;
  private defaultHeaders: Record<string, string>;
  private timeout: number;
  private beforeRequest?: (config: RequestConfig) => RequestConfig;
  private onError?: (error: ApiError | NetworkError | ValidationError) => void;

  constructor(options: ApiClientOptions = {}) {
    this.baseUrl = options.baseUrl || publicEnv.api.baseUrl;
    this.defaultHeaders = {
      'Content-Type': 'application/json',
      ...options.defaultHeaders,
    };
    this.timeout = options.timeout || 30000;
    this.beforeRequest = options.beforeRequest;
    this.onError = options.onError;
  }

  /**
   * Build full URL with query params
   */
  private buildUrl(path: string, query?: Record<string, string | number | boolean>): string {
    const url = new URL(path, this.baseUrl);
    
    if (query) {
      Object.entries(query).forEach(([key, value]) => {
        if (value !== null && value !== undefined) {
          url.searchParams.append(key, String(value));
        }
      });
    }

    return url.toString();
  }

  /**
   * Internal fetch with timeout & error handling
   */
  private async fetchWithTimeout(
    url: string,
    init: RequestInit
  ): Promise<Response> {
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), this.timeout);

    try {
      const response = await fetch(url, {
        ...init,
        signal: controller.signal,
      });
      return response;
    } catch (error) {
      if (error instanceof DOMException && error.name === 'AbortError') {
        throw new NetworkError('Request timeout', { timeout: this.timeout });
      }
      throw error;
    } finally {
      clearTimeout(timeoutId);
    }
  }

  /**
   * Core request method
   */
  async request<T = any>(
    path: string,
    config: RequestConfig = {}
  ): Promise<T> {
    let finalConfig = config;

    // Allow middleware to modify config
    if (this.beforeRequest) {
      finalConfig = this.beforeRequest(finalConfig);
    }

    const url = this.buildUrl(path, finalConfig.query);
    const method = finalConfig.method || 'GET';

    const headers = {
      ...this.defaultHeaders,
      ...finalConfig.headers,
    };

    const init: RequestInit = {
      method,
      headers,
    };

    // Add body for non-GET requests
    if (finalConfig.body !== undefined && method !== 'GET') {
      init.body = JSON.stringify(finalConfig.body);
    }

    // Add Next.js caching directives
    if (finalConfig.next) {
      (init as any).next = finalConfig.next;
    } else if (finalConfig.revalidate !== undefined) {
      (init as any).next = { revalidate: finalConfig.revalidate };
    }

    if (finalConfig.cache) {
      init.cache = finalConfig.cache;
    }

    if (finalConfig.tags && finalConfig.tags.length > 0) {
      (init as any).next = { ...(init as any).next, tags: finalConfig.tags };
    }

    try {
      const response = await this.fetchWithTimeout(url, init);

      // Handle error status codes
      if (!response.ok) {
        const error = await this.handleErrorResponse(response);
        if (this.onError) this.onError(error);
        throw error;
      }

      // Parse successful response
      const contentType = response.headers.get('content-type');
      if (!contentType?.includes('application/json')) {
        // If response isn't JSON, return text
        const text = await response.text();
        return text as any;
      }

      const data = await response.json();
      return data as T;
    } catch (error) {
      // Network/parsing errors
      if (error instanceof ApiError || error instanceof NetworkError || error instanceof ValidationError) {
        throw error;
      }

      if (error instanceof SyntaxError) {
        const validationError = new ValidationError('Invalid JSON response', {
          originalError: error,
        });
        if (this.onError) this.onError(validationError);
        throw validationError;
      }

      if (error instanceof TypeError) {
        const networkError = new NetworkError('Network request failed', {
          originalError: error,
        });
        if (this.onError) this.onError(networkError);
        throw networkError;
      }

      // Rethrow unknown errors
      throw error;
    }
  }

  /**
   * Parse error response and create appropriate error object
   */
  private async handleErrorResponse(response: Response): Promise<ApiError> {
    const status = response.status;
    const statusText = response.statusText;

    try {
      const data = await response.json();
      return new ApiError(data.message || statusText, {
        status,
        statusText,
        data,
      });
    } catch {
      // If we can't parse JSON error, create generic error
      const text = await response.text();
      return new ApiError(text || statusText, {
        status,
        statusText,
      });
    }
  }

  // Convenience methods

  get<T = any>(path: string, config?: RequestConfig): Promise<T> {
    return this.request<T>(path, { ...config, method: 'GET' });
  }

  post<T = any>(path: string, body?: any, config?: RequestConfig): Promise<T> {
    return this.request<T>(path, { ...config, method: 'POST', body });
  }

  put<T = any>(path: string, body?: any, config?: RequestConfig): Promise<T> {
    return this.request<T>(path, { ...config, method: 'PUT', body });
  }

  patch<T = any>(path: string, body?: any, config?: RequestConfig): Promise<T> {
    return this.request<T>(path, { ...config, method: 'PATCH', body });
  }

  delete<T = any>(path: string, config?: RequestConfig): Promise<T> {
    return this.request<T>(path, { ...config, method: 'DELETE' });
  }
}

/**
 * Create a pre-configured API client instance
 */
export function createApiClient(options?: ApiClientOptions): ApiClient {
  return new ApiClient({
    baseUrl: publicEnv.api.baseUrl,
    timeout: 30000,
    ...options,
  });
}

/**
 * Default singleton instance for general use
 */
export const apiClient = createApiClient();
