/**
 * Utility functions for input sanitization and XSS protection
 */

/**
 * Sanitizes a string by removing potentially dangerous HTML/script tags
 */
export function sanitizeString(input: string): string {
  if (typeof input !== 'string') return '';
  
  return input
    .replace(/[<>]/g, '') // Remove < and > characters
    .trim();
}

/**
 * Sanitizes an email address
 */
export function sanitizeEmail(email: string): string {
  if (typeof email !== 'string') return '';
  
  return email
    .toLowerCase()
    .trim()
    .replace(/[<>]/g, '');
}

/**
 * Sanitizes a phone number
 */
export function sanitizePhone(phone: string): string {
  if (typeof phone !== 'string') return '';
  
  return phone
    .replace(/[^\d+\-() ]/g, '') // Keep only digits, +, -, (, ), and spaces
    .trim();
}

/**
 * Sanitizes text for display (escapes HTML)
 */
export function escapeHtml(text: string): string {
  if (typeof text !== 'string') return '';
  
  const map: Record<string, string> = {
    '&': '&amp;',
    '<': '&lt;',
    '>': '&gt;',
    '"': '&quot;',
    "'": '&#039;',
  };
  
  return text.replace(/[&<>"']/g, (m) => map[m]);
}

/**
 * Validates and sanitizes a customer name
 */
export function sanitizeCustomerName(name: string): string {
  if (typeof name !== 'string') return '';
  
  return sanitizeString(name)
    .substring(0, 100); // Limit length
}

/**
 * Validates and sanitizes an order ID
 */
export function sanitizeOrderId(orderId: string): string {
  if (typeof orderId !== 'string') return '';
  
  return sanitizeString(orderId)
    .substring(0, 50); // Limit length
}

