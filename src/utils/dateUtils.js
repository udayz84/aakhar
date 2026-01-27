import { format, parse, isValid } from 'date-fns';

/**
 * Convert Excel serial number to JavaScript Date
 * Excel epoch starts from January 1, 1900
 */
export function excelSerialToDate(serial) {
  if (!serial || serial === 'NIL' || serial === 'N/A') return null;
  
  // If it's already a date object
  if (serial instanceof Date) return serial;
  
  // If it's a number (Excel serial number)
  if (typeof serial === 'number') {
    // Excel's epoch starts from January 1, 1900
    // But Excel incorrectly treats 1900 as a leap year, so we need to adjust
    const excelEpoch = new Date(1899, 11, 30);
    const millisecondsPerDay = 24 * 60 * 60 * 1000;
    const date = new Date(excelEpoch.getTime() + serial * millisecondsPerDay);
    return date;
  }
  
  // If it's a string, try to parse it
  if (typeof serial === 'string') {
    // Try common date formats
    const formats = [
      'dd/MM/yyyy',
      'dd-MM-yyyy',
      'yyyy-MM-dd',
      'MM/dd/yyyy',
      'dd/MM/yy',
      'dd-MM-yy'
    ];
    
    for (const fmt of formats) {
      try {
        const parsed = parse(serial.trim(), fmt, new Date());
        if (isValid(parsed)) return parsed;
      } catch (e) {
        // Continue to next format
      }
    }
    
    // Try native Date parsing
    const nativeParsed = new Date(serial);
    if (isValid(nativeParsed)) return nativeParsed;
  }
  
  return null;
}

/**
 * Format date for display
 */
export function formatDate(date, formatStr = 'dd/MM/yyyy') {
  if (!date) return '';
  const dateObj = date instanceof Date ? date : excelSerialToDate(date);
  if (!dateObj || !isValid(dateObj)) return '';
  return format(dateObj, formatStr);
}

/**
 * Format date for input fields (YYYY-MM-DD)
 */
export function formatDateForInput(date) {
  if (!date) return '';
  const dateObj = date instanceof Date ? date : excelSerialToDate(date);
  if (!dateObj || !isValid(dateObj)) return '';
  return format(dateObj, 'yyyy-MM-dd');
}
