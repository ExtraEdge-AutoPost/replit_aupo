import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

/**
 * Combines class names using clsx and tailwind-merge for optimal class handling
 * @param inputs Class names to be combined
 * @returns Optimized class string
 */
export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

/**
 * Formats a date in a localized format
 * @param date Date to format
 * @param locale Locale to use for formatting (default: browser's locale)
 * @param options Options for date formatting
 * @returns Formatted date string
 */
export function formatDate(
  date: Date | string | number,
  locale?: string,
  options: Intl.DateTimeFormatOptions = { 
    year: 'numeric', 
    month: 'long', 
    day: 'numeric' 
  }
): string {
  const dateObj = typeof date === 'string' || typeof date === 'number' 
    ? new Date(date) 
    : date;
    
  return new Intl.DateTimeFormat(locale, options).format(dateObj);
}

/**
 * Truncates a string to the specified length with ellipsis
 * @param str String to truncate
 * @param maxLength Maximum length before truncation
 * @param suffix Suffix to add when truncated (default: "...")
 * @returns Truncated string
 */
export function truncateString(
  str: string, 
  maxLength: number,
  suffix: string = "..."
): string {
  if (!str || str.length <= maxLength) {
    return str;
  }
  
  return `${str.substring(0, maxLength)}${suffix}`;
}

/**
 * Formats a file size in bytes to a human-readable format
 * @param bytes File size in bytes
 * @param decimals Number of decimal places (default: 2)
 * @returns Formatted file size string
 */
export function formatFileSize(bytes: number, decimals: number = 2): string {
  if (bytes === 0) return '0 Bytes';
  
  const k = 1024;
  const dm = decimals < 0 ? 0 : decimals;
  const sizes = ['Bytes', 'KB', 'MB', 'GB', 'TB'];
  
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  
  return parseFloat((bytes / Math.pow(k, i)).toFixed(dm)) + ' ' + sizes[i];
}

/**
 * Generates a random ID for temporary component keys
 * @param prefix Optional prefix for the ID
 * @returns A unique string ID
 */
export function generateId(prefix: string = 'id'): string {
  return `${prefix}_${Math.random().toString(36).substring(2, 9)}`;
}

/**
 * Debounces a function call
 * @param fn Function to debounce
 * @param delay Delay in milliseconds
 * @returns Debounced function
 */
export function debounce<T extends (...args: any[]) => any>(
  fn: T,
  delay: number
): (...args: Parameters<T>) => void {
  let timeoutId: ReturnType<typeof setTimeout> | null = null;
  
  return function(...args: Parameters<T>) {
    if (timeoutId) {
      clearTimeout(timeoutId);
    }
    
    timeoutId = setTimeout(() => {
      fn(...args);
    }, delay);
  };
}

/**
 * Converts array to object for faster lookups
 * @param array Array to convert
 * @param keyFn Function to extract key from array item
 * @returns Object with keys from array items
 */
export function arrayToObject<T, K extends string | number | symbol>(
  array: T[],
  keyFn: (item: T) => K
): Record<K, T> {
  return array.reduce((obj, item) => {
    const key = keyFn(item);
    return { ...obj, [key]: item };
  }, {} as Record<K, T>);
}

/**
 * Creates a throttled function that only invokes the provided function at most once per the specified interval
 * @param fn Function to throttle
 * @param limit The time limit in milliseconds
 * @returns Throttled function
 */
export function throttle<T extends (...args: any[]) => any>(
  fn: T,
  limit: number
): (...args: Parameters<T>) => void {
  let lastCall = 0;
  
  return function(...args: Parameters<T>) {
    const now = Date.now();
    if (now - lastCall >= limit) {
      lastCall = now;
      fn(...args);
    }
  };
}

/**
 * Safely parses JSON with error handling
 * @param str String to parse as JSON
 * @param fallback Fallback value if parsing fails (default: null)
 * @returns Parsed JSON or fallback value
 */
export function safeJsonParse<T>(str: string, fallback: T | null = null): T | null {
  try {
    return JSON.parse(str) as T;
  } catch (error) {
    console.error('JSON parse error:', error);
    return fallback;
  }
}


export function extractTagContent(tag:string, text:string) {
  const regex = new RegExp(`<${tag}>\\s*([\\s\\S]*?)\\s*<\/${tag}>`, "i");
  const match = text.match(regex);
  return match ? match[1].trim() : "";
}