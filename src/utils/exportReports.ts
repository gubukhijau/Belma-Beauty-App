import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import * as XLSX from 'xlsx';

export interface ReportExportOptions {
  title: string;
  subtitle: string;
  fileName: string;
  summaryRows: { label: string; value: string }[];
  headers: string[];
  rows: (string | number)[][];
}

export function exportReportToPDF(opts: ReportExportOptions): void {
  const doc = new jsPDF({ orientation: 'portrait', unit: 'pt', format: 'a4' });

  // Editorial header bar
  doc.setFillColor(255, 248, 242);
  doc.rect(0, 0, 595, 84, 'F');
  doc.setTextColor(53, 42, 37);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(18);
  doc.text(opts.title, 40, 38);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(10);
  doc.setTextColor(124, 106, 96);
  doc.text(opts.subtitle, 40, 56);
  doc.text(`Dicetak: ${new Date().toLocaleString('id-ID')}`, 40, 70);

  let cursorY = 104;

  if (opts.summaryRows.length > 0) {
    autoTable(doc, {
      startY: cursorY,
      head: [['Ringkasan Metrik', 'Nilai']],
      body: opts.summaryRows.map((s) => [s.label, s.value]),
      theme: 'grid',
      headStyles: { fillColor: [232, 121, 50], textColor: [255, 255, 255], fontStyle: 'bold' },
      styles: { fontSize: 9, textColor: [53, 42, 37], cellPadding: 6 },
      margin: { left: 40, right: 40 },
    });
    const finalY = (doc as unknown as { lastAutoTable?: { finalY: number } }).lastAutoTable?.finalY;
    cursorY = (finalY ?? cursorY + 80) + 18;
  }

  autoTable(doc, {
    startY: cursorY,
    head: [opts.headers],
    body: opts.rows.map((r) => r.map((cell) => String(cell))),
    theme: 'striped',
    headStyles: { fillColor: [53, 42, 37], textColor: [255, 252, 249], fontStyle: 'bold' },
    alternateRowStyles: { fillColor: [255, 248, 242] },
    styles: { fontSize: 8.5, textColor: [53, 42, 37], cellPadding: 5 },
    margin: { left: 40, right: 40 },
  });

  doc.save(`${opts.fileName}.pdf`);
}

export function exportReportToExcel(opts: ReportExportOptions): void {
  const workbook = XLSX.utils.book_new();

  const summarySheetData = [
    [opts.title],
    [opts.subtitle],
    [`Dicetak: ${new Date().toLocaleString('id-ID')}`],
    [],
    ['Metrik', 'Nilai'],
    ...opts.summaryRows.map((s) => [s.label, s.value]),
  ];
  const wsSummary = XLSX.utils.aoa_to_sheet(summarySheetData);
  XLSX.utils.book_append_sheet(workbook, wsSummary, 'Ringkasan');

  const detailData = [opts.headers, ...opts.rows];
  const wsDetail = XLSX.utils.aoa_to_sheet(detailData);
  XLSX.utils.book_append_sheet(workbook, wsDetail, 'Data Laporan');

  XLSX.writeFile(workbook, `${opts.fileName}.xlsx`);
}
