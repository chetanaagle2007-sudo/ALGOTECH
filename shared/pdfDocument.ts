import { formatAsciiCurrency } from './platform.ts';

/**
 * Pure TypeScript PDF 1.4 document builder (zero native or paid dependencies).
 * Compatible with Cloudflare Pages Functions, Vite/Browser, and Node test runners.
 */

function toAsciiSafe(input: string): string {
  return input
    .replace(/[\r\n\t]+/g, ' ')
    .replace(/[\u2018\u2019]/g, "'")
    .replace(/[\u201C\u201D]/g, '"')
    .replace(/[\u2013\u2014]/g, '-')
    .replace(/[^\x20-\x7E]/g, '?');
}

function escapePdfString(value: string): string {
  return toAsciiSafe(value).replace(/\\/g, '\\\\').replace(/\(/g, '\\(').replace(/\)/g, '\\)');
}

function wrapLine(text: string, maxChars: number): string[] {
  const clean = toAsciiSafe(text).trim();
  if (!clean) return [''];
  const words = clean.split(/\s+/);
  const lines: string[] = [];
  let current = '';

  for (const word of words) {
    if (!current) {
      current = word;
    } else if (current.length + 1 + word.length <= maxChars) {
      current += ` ${word}`;
    } else {
      lines.push(current);
      current = word;
    }
  }
  if (current) lines.push(current);
  return lines;
}

interface PdfTextLine {
  text: string;
  size?: number;
  bold?: boolean;
  indent?: number;
  spaceAfter?: number;
}

function renderPdfFromLines(docTitle: string, entries: PdfTextLine[]): Uint8Array {
  const pageWidth = 595;
  const pageHeight = 842;
  const marginX = 48;
  const bottomY = 56;

  const pages: string[][] = [[]];
  let cursorY: number;

  const pushHeaderBar = (commands: string[], isFirstPage: boolean) => {
    commands.push('0.035 0.043 0.063 rg 0 778 595 64 re f');
    commands.push('0.063 0.725 0.506 rg 0 776 595 2 re f');
    commands.push('BT /F2 14 Tf 0.973 0.980 0.988 rg 48 804 Td (ALGOTECH) Tj ET');
    commands.push(
      `BT /F1 9 Tf 0.204 0.827 0.600 rg 130 806 Td (${escapePdfString(isFirstPage ? 'Turning Ideas Into Intelligent Software' : docTitle)}) Tj ET`,
    );
  };

  pushHeaderBar(pages[0], true);
  cursorY = 748;

  for (const entry of entries) {
    const size = entry.size ?? 10;
    const indent = entry.indent ?? 0;
    const lineHeight = Math.round(size * 1.45);
    const maxChars = Math.max(28, Math.floor((pageWidth - marginX * 2 - indent) / (size * 0.52)));
    const wrapped = wrapLine(entry.text, maxChars);

    for (const line of wrapped) {
      if (cursorY - lineHeight < bottomY) {
        const nextPage: string[] = [];
        pushHeaderBar(nextPage, false);
        pages.push(nextPage);
        cursorY = 748;
      }

      const font = entry.bold ? '/F2' : '/F1';
      const color = size >= 15 ? '0.063 0.094 0.153' : '0.118 0.161 0.231';
      const x = marginX + indent;
      pages[pages.length - 1].push(
        `BT ${font} ${size} Tf ${color} rg ${x} ${cursorY} Td (${escapePdfString(line)}) Tj ET`,
      );
      cursorY -= lineHeight;
    }

    if (entry.spaceAfter) {
      cursorY -= entry.spaceAfter;
    }
  }

  for (let i = 0; i < pages.length; i += 1) {
    pages[i].push(
      `BT /F1 8 Tf 0.392 0.455 0.545 rg 48 30 Td (ALGOTECH Confidential Document  |  Page ${i + 1} of ${pages.length}) Tj ET`,
    );
  }

  const objects: string[] = [];
  // 1: Catalog, 2: Pages, 3: F1 Helvetica, 4: F2 Helvetica-Bold
  const pageObjNums: number[] = [];
  let nextObjNum = 5;

  for (const pageCmds of pages) {
    const contentStream = pageCmds.join('\n');
    const contentObjNum = nextObjNum;
    const pageObjNum = nextObjNum + 1;
    nextObjNum += 2;
    pageObjNums.push(pageObjNum);

    objects[contentObjNum] = `<< /Length ${contentStream.length} >>\nstream\n${contentStream}\nendstream`;
    objects[pageObjNum] =
      `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${pageWidth} ${pageHeight}] ` +
      `/Resources << /Font << /F1 3 0 R /F2 4 0 R >> >> /Contents ${contentObjNum} 0 R >>`;
  }

  objects[1] = '<< /Type /Catalog /Pages 2 0 R >>';
  objects[2] = `<< /Type /Pages /Kids [${pageObjNums.map((n) => `${n} 0 R`).join(' ')}] /Count ${pageObjNums.length} >>`;
  objects[3] = '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>';
  objects[4] = '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold >>';

  let pdf = '%PDF-1.4\n';
  const offsets: number[] = [0];

  for (let id = 1; id < objects.length; id += 1) {
    offsets[id] = pdf.length;
    pdf += `${id} 0 obj\n${objects[id]}\nendobj\n`;
  }

  const xrefOffset = pdf.length;
  pdf += `xref\n0 ${objects.length}\n`;
  pdf += '0000000000 65535 f \n';
  for (let id = 1; id < objects.length; id += 1) {
    pdf += `${String(offsets[id]).padStart(10, '0')} 00000 n \n`;
  }
  pdf += `trailer\n<< /Size ${objects.length} /Root 1 0 R >>\nstartxref\n${xrefOffset}\n%%EOF\n`;

  return new TextEncoder().encode(pdf);
}

export interface ProposalPdfInput {
  id: string;
  title: string;
  version: number;
  status: string;
  clientName: string;
  clientEmail: string;
  companyName?: string;
  overview: string;
  scopeOfWork: string;
  deliverables: string[];
  technologies: string[];
  currency: string;
  subtotalMinor: number;
  discountMinor: number;
  taxMinor: number;
  totalMinor: number;
  advanceAmountMinor: number;
  paymentTerms: string;
  estimatedDelivery: string;
  conditions: string;
  expiresAt?: string | null;
  acceptedAt?: string | null;
  items: Array<{ title: string; quantity: number; unitAmountMinor: number; lineTotalMinor: number }>;
  milestones: Array<{ title: string; deliverable: string; amountMinor: number; dueOffsetDays?: number | null }>;
}

export function buildProposalPdfBytes(input: ProposalPdfInput): Uint8Array {
  const lines: PdfTextLine[] = [
    { text: `PROJECT PROPOSAL (v${input.version})`, size: 17, bold: true, spaceAfter: 4 },
    { text: input.title, size: 13, bold: true, spaceAfter: 8 },
    {
      text: `Client: ${input.clientName}${input.companyName ? ` (${input.companyName})` : ''}  |  ${input.clientEmail}`,
      size: 10,
    },
    {
      text: `Status: ${input.status.toUpperCase()}  |  Proposal ID: ${input.id}`,
      size: 9,
      spaceAfter: 4,
    },
    {
      text: `Estimated Delivery: ${input.estimatedDelivery}${input.expiresAt ? `  |  Valid Until: ${input.expiresAt.slice(0, 10)}` : ''}`,
      size: 9,
      spaceAfter: 10,
    },
    { text: '1. Project Overview', size: 12, bold: true, spaceAfter: 3 },
    { text: input.overview, size: 10, spaceAfter: 8 },
    { text: '2. Scope of Work', size: 12, bold: true, spaceAfter: 3 },
    { text: input.scopeOfWork, size: 10, spaceAfter: 8 },
  ];

  if (input.deliverables.length > 0) {
    lines.push({ text: '3. Deliverables', size: 12, bold: true, spaceAfter: 3 });
    for (const d of input.deliverables) {
      lines.push({ text: `- ${d}`, size: 10, indent: 10 });
    }
    lines.push({ text: '', spaceAfter: 6 });
  }

  if (input.technologies.length > 0) {
    lines.push({ text: '4. Proposed Technologies', size: 12, bold: true, spaceAfter: 3 });
    lines.push({ text: input.technologies.join(', '), size: 10, spaceAfter: 8 });
  }

  if (input.items.length > 0) {
    lines.push({ text: '5. Pricing Breakdown', size: 12, bold: true, spaceAfter: 3 });
    for (const item of input.items) {
      lines.push({
        text: `- ${item.title} (Qty ${item.quantity} x ${formatAsciiCurrency(item.unitAmountMinor, input.currency)}) = ${formatAsciiCurrency(item.lineTotalMinor, input.currency)}`,
        size: 10,
        indent: 10,
      });
    }
    lines.push({ text: '', spaceAfter: 4 });
  }

  lines.push(
    { text: `Subtotal: ${formatAsciiCurrency(input.subtotalMinor, input.currency)}`, size: 10, indent: 10 },
    { text: `Discount: ${formatAsciiCurrency(input.discountMinor, input.currency)}`, size: 10, indent: 10 },
    { text: `Tax: ${formatAsciiCurrency(input.taxMinor, input.currency)}`, size: 10, indent: 10 },
    { text: `Total Proposal Value: ${formatAsciiCurrency(input.totalMinor, input.currency)}`, size: 11, bold: true, indent: 10 },
    {
      text: `Advance Required on Acceptance: ${formatAsciiCurrency(input.advanceAmountMinor, input.currency)}`,
      size: 10,
      bold: true,
      indent: 10,
      spaceAfter: 8,
    },
  );

  if (input.milestones.length > 0) {
    lines.push({ text: '6. Delivery Milestones', size: 12, bold: true, spaceAfter: 3 });
    input.milestones.forEach((m, idx) => {
      const timing = m.dueOffsetDays != null ? `Day ${m.dueOffsetDays}` : 'Scheduled';
      lines.push({
        text: `${idx + 1}. ${m.title} (${timing}) - ${formatAsciiCurrency(m.amountMinor, input.currency)}${m.deliverable ? ` | Deliverable: ${m.deliverable}` : ''}`,
        size: 10,
        indent: 10,
      });
    });
    lines.push({ text: '', spaceAfter: 8 });
  }

  lines.push({ text: '7. Payment Terms & Conditions', size: 12, bold: true, spaceAfter: 3 });
  lines.push({ text: `Payment Terms: ${input.paymentTerms}`, size: 10, spaceAfter: 4 });
  if (input.conditions) {
    lines.push({ text: `Conditions: ${input.conditions}`, size: 10, spaceAfter: 6 });
  }
  if (input.acceptedAt) {
    lines.push({
      text: `CLIENT ACCEPTANCE RECORDED: Accepted v${input.version} on ${input.acceptedAt}`,
      size: 10,
      bold: true,
    });
  }

  return renderPdfFromLines(`Proposal v${input.version} - ${input.title}`, lines);
}

export interface InvoicePdfInput {
  invoiceNumber: string;
  status: string;
  invoiceKind: string;
  businessName: string;
  taxRegistrationLabel?: string;
  taxRegistrationId?: string;
  clientName: string;
  clientEmail: string;
  companyName?: string;
  projectTitle?: string;
  currency: string;
  subtotalMinor: number;
  taxMinor: number;
  totalMinor: number;
  paidMinor: number;
  dueDate: string;
  issuedAt: string;
  paymentTerms: string;
  notes?: string;
  items: Array<{ description: string; quantity: number; unitAmountMinor: number; lineTotalMinor: number }>;
  payments: Array<{ receiptNumber?: string; provider: string; status: string; amountMinor: number; verifiedAt?: string }>;
}

export function buildInvoicePdfBytes(input: InvoicePdfInput): Uint8Array {
  const balanceMinor = Math.max(0, input.totalMinor - input.paidMinor);
  const lines: PdfTextLine[] = [
    { text: `INVOICE ${input.invoiceNumber}`, size: 17, bold: true, spaceAfter: 4 },
    {
      text: `Issuer: ${input.businessName}${input.taxRegistrationId ? `  |  ${input.taxRegistrationLabel || 'Tax ID'}: ${input.taxRegistrationId}` : ''}`,
      size: 10,
    },
    {
      text: `Bill To: ${input.clientName}${input.companyName ? ` (${input.companyName})` : ''}  |  ${input.clientEmail}`,
      size: 10,
    },
    {
      text: `Status: ${input.status.toUpperCase()}  |  Kind: ${input.invoiceKind.toUpperCase()}  |  Issued: ${input.issuedAt.slice(0, 10)}  |  Due: ${input.dueDate}`,
      size: 9,
      spaceAfter: 6,
    },
  ];

  if (input.projectTitle) {
    lines.push({ text: `Project Reference: ${input.projectTitle}`, size: 10, spaceAfter: 8 });
  }

  lines.push({ text: 'Line Items', size: 12, bold: true, spaceAfter: 3 });
  for (const item of input.items) {
    lines.push({
      text: `- ${item.description} (Qty ${item.quantity} x ${formatAsciiCurrency(item.unitAmountMinor, input.currency)}) = ${formatAsciiCurrency(item.lineTotalMinor, input.currency)}`,
      size: 10,
      indent: 10,
    });
  }

  lines.push(
    { text: '', spaceAfter: 4 },
    { text: `Subtotal: ${formatAsciiCurrency(input.subtotalMinor, input.currency)}`, size: 10, indent: 10 },
    { text: `Tax: ${formatAsciiCurrency(input.taxMinor, input.currency)}`, size: 10, indent: 10 },
    { text: `Invoice Total: ${formatAsciiCurrency(input.totalMinor, input.currency)}`, size: 11, bold: true, indent: 10 },
    { text: `Verified Paid: ${formatAsciiCurrency(input.paidMinor, input.currency)}`, size: 10, indent: 10 },
    { text: `Balance Due: ${formatAsciiCurrency(balanceMinor, input.currency)}`, size: 11, bold: true, indent: 10, spaceAfter: 8 },
  );

  if (input.payments.length > 0) {
    lines.push({ text: 'Recorded Payments & Receipts', size: 12, bold: true, spaceAfter: 3 });
    for (const p of input.payments) {
      lines.push({
        text: `- ${p.receiptNumber || 'Pending Receipt'} | ${p.provider.toUpperCase()} | ${p.status.toUpperCase()} | ${formatAsciiCurrency(p.amountMinor, input.currency)}${p.verifiedAt ? ` | ${p.verifiedAt.slice(0, 10)}` : ''}`,
        size: 9,
        indent: 10,
      });
    }
    lines.push({ text: '', spaceAfter: 8 });
  }

  lines.push({ text: `Payment Terms: ${input.paymentTerms}`, size: 9, spaceAfter: 4 });
  if (input.notes) {
    lines.push({ text: `Notes: ${input.notes}`, size: 9 });
  }

  return renderPdfFromLines(`Invoice ${input.invoiceNumber}`, lines);
}
