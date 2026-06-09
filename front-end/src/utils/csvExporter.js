/**
 * Utility for exporting data to CSV format
 */

/**
 * Convert JSON data to CSV string
 * @param {Array} data - Array of objects to convert to CSV
 * @param {Array} headers - Array of header objects with title and key properties
 * @returns {string} CSV formatted string
 */
export const convertToCSV = (data, headers) => {
  if (!data || !data.length || !headers || !headers.length) {
    return '';
  }

  const headerRow = headers.map(header => `"${header.title}"`).join(',');

  const rows = data.map(item => {
    return headers.map(header => {
      const value = item[header.key];

      if (value === null || value === undefined) {
        return '""';
      } else if (typeof value === 'string') {
        return `"${value.replace(/"/g, '""')}"`;
      } else if (value instanceof Date) {
        return `"${value.toISOString()}"`;
      } else {
        return `"${value}"`;
      }
    }).join(',');
  }).join('\n');

  return `${headerRow}\n${rows}`;
};

/**
 * Download CSV data as a file
 * @param {string} csvContent - CSV content to download
 * @param {string} fileName - Name of the file to download
 */
export const downloadCSV = (csvContent, fileName) => {
  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });

  const link = document.createElement('a');

  const url = URL.createObjectURL(blob);

  link.setAttribute('href', url);
  link.setAttribute('download', fileName);
  link.style.visibility = 'hidden';

  document.body.appendChild(link);

  link.click();

  document.body.removeChild(link);
};

/**
 * Export data to CSV and download
 * @param {Array} data - Array of objects to export
 * @param {Array} headers - Array of header objects with title and key properties
 * @param {string} fileName - Name of the file to download
 */
export const exportToCSV = (data, headers, fileName) => {
  const csvContent = convertToCSV(data, headers);
  downloadCSV(csvContent, fileName);
};
