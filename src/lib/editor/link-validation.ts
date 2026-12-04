/**
 * URL validation and normalization for link handling
 */

function isInternalPath(input: string): boolean {
  const trimmed = input.trim();
  return /^\/(?!\/)\S*$/.test(trimmed) && !/javascript:/i.test(trimmed) && !trimmed.includes('<');
}

/**
 * Normalize URL by adding protocol if missing.
 * Keeps in-site paths like /products/abc as relative links.
 */
export function normalizeUrl(input: string): string {
  const trimmed = input.trim();
  
  if (!trimmed) return '';
  if (isInternalPath(trimmed)) return trimmed;
  if (/^mailto:/i.test(trimmed)) return trimmed;
  
  // Already has protocol
  if (/^https?:\/\//i.test(trimmed)) {
    return trimmed;
  }
  
  // Add https:// by default
  return `https://${trimmed}`;
}

/**
 * Validate if string is a valid URL
 */
export function isValidUrl(input: string): boolean {
  const trimmed = input.trim();
  
  if (!trimmed) return false;
  if (isInternalPath(trimmed)) return true;
  if (/^mailto:[^\s@]+@[^\s@]+$/i.test(trimmed)) return true;
  
  try {
    const normalized = normalizeUrl(trimmed);
    const url = new URL(normalized);
    
    // Must have valid protocol and hostname
    return (
      (url.protocol === 'http:' || url.protocol === 'https:') &&
      url.hostname.length > 0 &&
      url.hostname.includes('.')
    );
  } catch {
    return false;
  }
}

/**
 * Get validation error message
 */
export function getUrlError(input: string): string | null {
  const trimmed = input.trim();
  
  if (!trimmed) {
    return 'URL cannot be empty';
  }
  
  if (!isValidUrl(trimmed)) {
    return 'Invalid URL. Use example.com, https://example.com, or an internal path such as /products/...';
  }
  
  return null;
}

/**
 * Sanitize URL input
 */
export function sanitizeUrlInput(input: string): string {
  return input.trim();
}
