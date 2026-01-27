import * as XLSX from 'xlsx';
import { transformExcelData } from './dataTransform';

/**
 * Parse Excel file and return projects data
 */
export function parseExcelFile(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    
    reader.onload = (e) => {
      try {
        const data = new Uint8Array(e.target.result);
        const workbook = XLSX.read(data, { type: 'array' });
        
        // Get first sheet
        const sheetName = workbook.SheetNames[0];
        const worksheet = workbook.Sheets[sheetName];
        
        // Convert to JSON
        const jsonData = XLSX.utils.sheet_to_json(worksheet, { 
          defval: null,
          raw: false // Get formatted values
        });
        
        // Transform to normalized bundle (projects + related tables)
        const bundle = transformExcelData(jsonData);
        
        resolve({
          bundle,
          sheetName,
          totalRows: jsonData.length,
          importedRows: bundle.projects.length,
          counts: {
            projects: bundle.projects.length,
            contacts: bundle.contacts.length,
            subcontractors: bundle.subcontractors.length,
            subcontractWorkOrders: bundle.subcontractWorkOrders.length,
            documents: bundle.documents.length
          }
        });
      } catch (error) {
        reject(new Error(`Failed to parse Excel file: ${error.message}`));
      }
    };
    
    reader.onerror = () => {
      reject(new Error('Failed to read file'));
    };
    
    reader.readAsArrayBuffer(file);
  });
}

/**
 * Validate Excel file
 */
export function validateExcelFile(file) {
  if (!file) {
    return { valid: false, error: 'No file selected' };
  }
  
  const validTypes = [
    'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet', // .xlsx
    'application/vnd.ms-excel', // .xls
    'application/vnd.ms-excel.sheet.macroEnabled.12' // .xlsm
  ];
  
  const validExtensions = ['.xlsx', '.xls', '.xlsm'];
  const fileName = file.name.toLowerCase();
  
  const hasValidExtension = validExtensions.some(ext => fileName.endsWith(ext));
  const hasValidType = validTypes.includes(file.type) || hasValidExtension;
  
  if (!hasValidType) {
    return {
      valid: false,
      error: 'Invalid file type. Please upload an Excel file (.xlsx, .xls, .xlsm)'
    };
  }
  
  // Check file size (max 10MB)
  const maxSize = 10 * 1024 * 1024; // 10MB
  if (file.size > maxSize) {
    return {
      valid: false,
      error: 'File size exceeds 10MB limit'
    };
  }
  
  return { valid: true };
}
