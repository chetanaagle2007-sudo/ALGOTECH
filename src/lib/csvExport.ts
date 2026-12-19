import { buildCsvDocument, escapeCsvCell } from '../../shared/csvExport.ts';

export { buildCsvDocument, escapeCsvCell };

export function triggerCsvDownload(fileName: string, headers: string[], rows: Array<Array<unknown>>): void {
  const csv = buildCsvDocument(headers, rows);
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = fileName.replace(/[^A-Za-z0-9._-]/g, '-');
  document.body.appendChild(link);
  link.click();
  link.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}
