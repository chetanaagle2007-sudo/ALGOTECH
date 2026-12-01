export const PROJECT_STATUSES = [
  'Enquiry Received',
  'Under Review',
  'Proposal Sent',
  'Awaiting Approval',
  'Approved',
  'Advance Payment Pending',
  'In Progress',
  'Development',
  'Testing & QA',
  'Client Review',
  'Final Payment Pending',
  'Completed',
  'Delivered',
  'On Hold',
  'Cancelled',
] as const;

export type ProjectStatus = (typeof PROJECT_STATUSES)[number];

export const PROJECT_TRANSITIONS: Record<ProjectStatus, readonly ProjectStatus[]> = {
  'Enquiry Received': ['Under Review', 'Proposal Sent', 'On Hold', 'Cancelled'],
  'Under Review': ['Proposal Sent', 'Awaiting Approval', 'On Hold', 'Cancelled'],
  'Proposal Sent': ['Awaiting Approval', 'Approved', 'Under Review', 'On Hold', 'Cancelled'],
  'Awaiting Approval': ['Approved', 'Proposal Sent', 'On Hold', 'Cancelled'],
  Approved: ['Advance Payment Pending', 'In Progress', 'On Hold', 'Cancelled'],
  'Advance Payment Pending': ['In Progress', 'Development', 'On Hold', 'Cancelled'],
  'In Progress': ['Development', 'Testing & QA', 'Client Review', 'On Hold', 'Cancelled'],
  Development: ['Testing & QA', 'Client Review', 'In Progress', 'On Hold', 'Cancelled'],
  'Testing & QA': ['Client Review', 'Development', 'Final Payment Pending', 'Completed', 'On Hold', 'Cancelled'],
  'Client Review': ['Development', 'Testing & QA', 'Final Payment Pending', 'Completed', 'Delivered', 'On Hold', 'Cancelled'],
  'Final Payment Pending': ['Completed', 'Delivered', 'On Hold', 'Cancelled'],
  Completed: ['Delivered', 'Final Payment Pending', 'On Hold'],
  Delivered: [],
  'On Hold': [
    'Under Review',
    'Proposal Sent',
    'Awaiting Approval',
    'Approved',
    'Advance Payment Pending',
    'In Progress',
    'Development',
    'Testing & QA',
    'Client Review',
    'Final Payment Pending',
    'Cancelled',
  ],
  Cancelled: [],
};

export function isValidProjectStatus(value: string): value is ProjectStatus {
  return (PROJECT_STATUSES as readonly string[]).includes(value);
}

export function isValidProjectTransition(from: ProjectStatus, to: ProjectStatus): boolean {
  if (from === to) return true;
  return PROJECT_TRANSITIONS[from].includes(to);
}

export interface ProgressMilestoneLike {
  status: 'pending' | 'in_progress' | 'in_review' | 'completed';
}

export interface ProgressTaskLike {
  status: 'todo' | 'in_progress' | 'blocked' | 'done';
}

/**
 * Derives genuine completion percentage strictly from recorded milestones or tasks.
 * Returns 0 when neither milestones nor tasks exist (never fabricated).
 */
export function calculateProjectProgress(
  milestones: readonly ProgressMilestoneLike[],
  tasks: readonly ProgressTaskLike[] = [],
): number {
  if (milestones.length > 0) {
    const score = milestones.reduce((acc, item) => {
      if (item.status === 'completed') return acc + 1;
      if (item.status === 'in_review') return acc + 0.75;
      if (item.status === 'in_progress') return acc + 0.35;
      return acc;
    }, 0);
    return Math.round((score / milestones.length) * 100);
  }

  if (tasks.length > 0) {
    const done = tasks.filter((t) => t.status === 'done').length;
    return Math.round((done / tasks.length) * 100);
  }

  return 0;
}

export const SUPPORTED_CURRENCIES = ['INR', 'USD', 'EUR', 'GBP'] as const;
export type SupportedCurrency = (typeof SUPPORTED_CURRENCIES)[number];

export function formatMinorCurrency(amountMinor: number, currency: string): string {
  const code = (currency || 'INR').toUpperCase();
  const safeMinor = Number.isFinite(amountMinor) ? amountMinor : 0;
  const major = safeMinor / 100;
  try {
    return new Intl.NumberFormat(code === 'INR' ? 'en-IN' : 'en-US', {
      style: 'currency',
      currency: code,
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    }).format(major);
  } catch {
    return `${code} ${major.toFixed(2)}`;
  }
}

export function formatAsciiCurrency(amountMinor: number, currency: string): string {
  const code = (currency || 'INR').toUpperCase();
  const safeMinor = Number.isFinite(amountMinor) ? amountMinor : 0;
  return `${code} ${(safeMinor / 100).toFixed(2)}`;
}

export const ALLOWED_ATTACHMENT_MIME_TYPES = new Set([
  'application/pdf',
  'image/png',
  'image/jpeg',
  'image/webp',
  'text/plain',
  'text/markdown',
  'application/zip',
]);

export const MAX_MESSAGE_ATTACHMENT_BYTES = 10 * 1024 * 1024;
export const MAX_PROJECT_DOCUMENT_BYTES = 20 * 1024 * 1024;

export function sanitizeStorageFileName(fileName: string): string {
  const base = fileName.split(/[\\/]/).pop() || 'document';
  const cleaned = base.replace(/[^A-Za-z0-9._-]/g, '_').replace(/\.{2,}/g, '.');
  return cleaned.slice(0, 100) || 'document';
}

export function validateAttachmentMetadata(params: {
  fileName: string;
  mimeType: string;
  sizeBytes: number;
  maxBytes?: number;
}): { valid: true; sanitizedName: string } | { valid: false; reason: string } {
  const maxBytes = params.maxBytes ?? MAX_MESSAGE_ATTACHMENT_BYTES;
  if (!params.fileName || params.fileName.trim().length === 0) {
    return { valid: false, reason: 'File name is required.' };
  }
  if (!ALLOWED_ATTACHMENT_MIME_TYPES.has(params.mimeType.toLowerCase())) {
    return {
      valid: false,
      reason: 'Unsupported file type. Allowed: PDF, PNG, JPEG, WEBP, TXT, MD, ZIP.',
    };
  }
  if (!Number.isFinite(params.sizeBytes) || params.sizeBytes <= 0 || params.sizeBytes > maxBytes) {
    return {
      valid: false,
      reason: `File size must be between 1 byte and ${Math.round(maxBytes / (1024 * 1024))} MB.`,
    };
  }
  return { valid: true, sanitizedName: sanitizeStorageFileName(params.fileName) };
}
