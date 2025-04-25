import { QueryClient, QueryFunction, DefaultOptions } from "@tanstack/react-query";
import { toast } from "@/hooks/use-toast";

/**
 * HTTP methods type
 */
export type HttpMethod = 'GET' | 'POST' | 'PUT' | 'DELETE' | 'PATCH';

/**
 * API request options
 */
export interface ApiRequestOptions {
  headers?: Record<string, string>;
  signal?: AbortSignal;
  timeout?: number;
  skipErrorToast?: boolean;
}

/**
 * Error handling configuration
 */
const ERROR_MESSAGES = {
  network: 'Network error. Please check your connection and try again.',
  timeout: 'Request timed out. Please try again.',
  server: 'Server error. Our team has been notified.',
  unauthorized: 'Please log in to continue.',
  forbidden: 'You don\'t have permission to access this resource.',
  notFound: 'The requested resource was not found.',
  default: 'Something went wrong. Please try again later.'
};

/**
 * Handle API errors with improved error messages
 * @param response The API response
 * @param skipErrorToast Whether to skip displaying error toast
 */
async function handleApiError(response: Response, skipErrorToast = false): Promise<never> {
  let errorMessage = ERROR_MESSAGES.default;
  let errorData: any = null;
  
  // Check for authentication errors (401 Unauthorized, 403 Forbidden)
  if (response.status === 401 || response.status === 403) {
    // Clear the token from localStorage
    localStorage.removeItem('authToken');
    // Redirect to login page, preserving the intended destination
    // Note: This assumes a router is available globally or you use window.location
    const currentPath = window.location.pathname + window.location.search;
    window.location.href = `/auth?returnUrl=${encodeURIComponent(currentPath)}`;
  }
  
  try {
    // Try to parse error response as JSON
    errorData = await response.json();
    errorMessage = errorData.message || errorData.error || errorMessage;
  } catch (e) {
    // If not JSON, get text
    try {
      const text = await response.text();
      if (text) errorMessage = text;
    } catch (textError) {
      console.error('Error parsing error response:', textError);
    }
  }
  
  // Select appropriate error message based on status code
  switch (response.status) {
    case 401:
      errorMessage = ERROR_MESSAGES.unauthorized;
      break;
    case 403:
      errorMessage = ERROR_MESSAGES.forbidden;
      break;
    case 404:
      errorMessage = ERROR_MESSAGES.notFound;
      break;
    case 500:
      errorMessage = ERROR_MESSAGES.server;
      break;
  }
  
  // Create structured error
  const error: any = new Error(errorMessage);
  error.status = response.status;
  error.statusText = response.statusText;
  error.data = errorData;
  
  // Show toast if not skipped
  if (!skipErrorToast) {
    toast({
      title: `Error ${response.status}`,
      description: errorMessage,
      variant: 'destructive'
    });
  }
  
  throw error;
}

/**
 * Create a request timeout promise
 * @param ms Timeout in milliseconds
 */
function createTimeoutPromise(ms: number): Promise<never> {
  return new Promise((_, reject) => {
    setTimeout(() => {
      reject(new Error(ERROR_MESSAGES.timeout));
    }, ms);
  });
}

/**
 * Make an API request with improved error handling and timeout support
 * @param method HTTP method
 * @param url Request URL
 * @param data Request data (for POST, PUT, PATCH)
 * @param options Additional request options
 */
export async function apiRequest<T = any>(
  method: HttpMethod,
  url: string,
  data?: unknown,
  options: ApiRequestOptions = {}
): Promise<T> {
  const { 
    headers = {}, 
    signal,
    timeout = 30000,
    skipErrorToast = false
  } = options;
  
  // Set up request headers with content type for data
  const requestHeaders: Record<string, string> = {
    ...headers,
  };
  
  if (data && method !== 'GET') {
    requestHeaders['Content-Type'] = 'application/json';
  }
  
  // --- Add JWT Token to Header --- //
  const token = localStorage.getItem('authToken');
  if (token) {
    requestHeaders['Authorization'] = `Bearer ${token}`;
  }
  // --- End JWT Token Add --- //
  
  try {
    // Create fetch promise
    const fetchPromise = fetch(url, {
      method,
      headers: requestHeaders,
      body: data && method !== 'GET' ? JSON.stringify(data) : undefined,
      signal,
      credentials: 'same-origin',
    });
    
    // Race fetch against timeout
    const response = await Promise.race([
      fetchPromise,
      createTimeoutPromise(timeout)
    ]);
    
    // Handle successful response
    if (response.ok) {
      // Check if response has content
      const contentType = response.headers.get('content-type');
      if (contentType && contentType.includes('application/json')) {
        return response.json();
      } else {
        // Handle empty responses
        const text = await response.text();
        return (text ? JSON.parse(text) : {}) as T;
      }
    }
    
    // Handle error responses
    return handleApiError(response, skipErrorToast);
  } catch (error) {
    // Handle network errors
    const isNetworkError = error instanceof TypeError && error.message.includes('fetch');
    const errorMessage = isNetworkError ? ERROR_MESSAGES.network : (error as Error).message;
    
    if (!skipErrorToast) {
      toast({
        title: 'Request Failed',
        description: errorMessage,
        variant: 'destructive'
      });
    }
    
    throw error;
  }
}

/**
 * Generic query function for React Query
 */
export const getQueryFn: <T>() => QueryFunction<T> =
  () =>
  async ({ queryKey, signal }) => {
    const url = queryKey[0] as string;
    return apiRequest<T>('GET', url, undefined, { signal });
  };

/**
 * Default React Query options
 */
const defaultQueryOptions: DefaultOptions = {
  queries: {
    queryFn: getQueryFn(),
    staleTime: 60000, // 1 minute
    gcTime: 300000,   // 5 minutes
    refetchOnWindowFocus: import.meta.env.PROD, // Only in production
    refetchOnReconnect: true,
    retry: 1,
    retryDelay: attempt => Math.min(1000 * 2 ** attempt, 30000),
  },
  mutations: {
    retry: 0,
    onError: (error: any) => {
      // Global mutation error handler
      console.error('Mutation error:', error);
    }
  },
};

/**
 * Configured QueryClient instance
 */
export const queryClient = new QueryClient({
  defaultOptions: defaultQueryOptions,
});
