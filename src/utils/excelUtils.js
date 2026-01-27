/**
 * Remove commas and convert to number
 */
export function parseNumber(value) {
  if (!value || value === 'N/A' || value === 'NIL') return null;
  
  if (typeof value === 'number') return value;
  
  if (typeof value === 'string') {
    // Remove commas, spaces, currency symbols
    const cleaned = value.replace(/[,\s₹$]/g, '');
    const num = parseFloat(cleaned);
    return isNaN(num) ? null : num;
  }
  
  return null;
}

/**
 * Parse percentage value
 */
export function parsePercentage(value) {
  if (!value || value === 'N/A' || value === 'NIL') return null;
  
  if (typeof value === 'number') return value;
  
  if (typeof value === 'string') {
    // Remove % sign and parse
    const cleaned = value.replace(/%/g, '').trim();
    const num = parseFloat(cleaned);
    return isNaN(num) ? null : num;
  }
  
  return null;
}

/**
 * Clean string value
 */
export function cleanString(value) {
  if (!value) return '';
  if (typeof value === 'number') return String(value);
  return String(value).trim();
}

/**
 * Split multiple values (handles newlines, semicolons, etc.)
 */
export function splitMultipleValues(value) {
  if (!value) return [];
  const str = cleanString(value);
  if (!str) return [];
  
  // Split by newlines, semicolons, or multiple spaces
  return str
    .split(/[\r\n]+|;|  +/)
    .map(s => s.trim())
    .filter(s => s.length > 0);
}
