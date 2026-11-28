// Reference date for demo consistency with Nov 2026 renewal timeline
export const DEMO_TODAY = '2026-11-23';

export function formatINR(amount: number): string {
  if (Number.isNaN(amount)) return '₹0';
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0,
  }).format(amount);
}

export function formatNumberIN(val: number | string | null | undefined): string {
  if (val === null || val === undefined || val === '') return '';
  const num = typeof val === 'string' ? Number(val.replace(/[^0-9.-]/g, '')) : val;
  if (Number.isNaN(num)) return '';
  return num.toLocaleString('en-IN');
}

export function parseNumberIN(val: string): number {
  if (!val) return 0;
  const cleaned = val.replace(/[^0-9.-]/g, '');
  const parsed = Number(cleaned);
  return Number.isNaN(parsed) ? 0 : parsed;
}

export function formatIndianDenomination(amount: number): string {
  if (!amount || amount <= 0) return '';
  if (amount >= 10000000) {
    const cr = amount / 10000000;
    return `${cr % 1 === 0 ? cr : cr.toFixed(2)} Cr`;
  }
  if (amount >= 100000) {
    const lk = amount / 100000;
    return `${lk % 1 === 0 ? lk : lk.toFixed(2)} Lakh`;
  }
  if (amount >= 1000) {
    const th = amount / 1000;
    return `${th % 1 === 0 ? th : th.toFixed(1)}k`;
  }
  return '';
}

export function formatINRLakhs(amount: number): string {
  if (amount >= 100000) {
    return `₹${(amount / 100000).toFixed(1)} L`;
  }
  return formatINR(amount);
}

export function formatShortDate(dateStr: string): string {
  if (!dateStr) return '—';
  const parsed = new Date(dateStr.includes('T') ? dateStr : `${dateStr}T00:00:00`);
  if (Number.isNaN(parsed.getTime())) return dateStr;
  return parsed.toLocaleDateString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
}

export function formatDayMonth(dateStr: string): string {
  if (!dateStr) return '—';
  const parsed = new Date(dateStr.includes('T') ? dateStr : `${dateStr}T00:00:00`);
  if (Number.isNaN(parsed.getTime())) return dateStr;
  return parsed.toLocaleDateString('en-IN', {
    day: '2-digit',
    month: 'short',
  });
}

export function getDaysUntil(dateStr: string, fromDateStr: string = DEMO_TODAY): number {
  const target = new Date(`${dateStr}T00:00:00`).getTime();
  const base = new Date(`${fromDateStr}T00:00:00`).getTime();
  if (Number.isNaN(target) || Number.isNaN(base)) return 0;
  return Math.round((target - base) / (1000 * 60 * 60 * 24));
}

export function getExpiryCountdownLabel(dateStr: string): { label: string; tone: 'danger' | 'warning' | 'success' | 'neutral' } {
  const days = getDaysUntil(dateStr);
  if (days < 0) return { label: `${Math.abs(days)} days grace`, tone: 'danger' };
  if (days === 0) return { label: 'Due today', tone: 'danger' };
  if (days <= 10) return { label: `${days} days left`, tone: 'warning' };
  if (days <= 30) return { label: `${days} days left`, tone: 'success' };
  return { label: `${days} days left`, tone: 'neutral' };
}

export function getCoverageProgressPercent(startDate: string, expiryDate: string): number {
  const start = new Date(`${startDate}T00:00:00`).getTime();
  const end = new Date(`${expiryDate}T00:00:00`).getTime();
  const now = new Date(`${DEMO_TODAY}T00:00:00`).getTime();
  if (Number.isNaN(start) || Number.isNaN(end) || end <= start) return 50;
  const pct = Math.round(((now - start) / (end - start)) * 100);
  return Math.max(8, Math.min(100, pct));
}

export function exportToCSV<T extends Record<string, unknown>>(rows: T[], filename: string): void {
  if (!rows.length) return;
  const headers = Object.keys(rows[0]);
  const csvLines = [
    headers.join(','),
    ...rows.map((row) =>
      headers
        .map((h) => {
          const val = row[h] ?? '';
          const str = String(val).replace(/"/g, '""');
          return /[",\n]/.test(str) ? `"${str}"` : str;
        })
        .join(',')
    ),
  ];
  const blob = new Blob([csvLines.join('\n')], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.setAttribute('download', filename.endsWith('.csv') ? filename : `${filename}.csv`);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

export interface ParsedCSVRow {
  policyNumber: string;
  clientName: string;
  insurerName: string;
  premium: number;
  expiryDate: string;
  status?: string;
}

export function parseRenewalCSV(csvText: string): { rows: ParsedCSVRow[]; errors: string[] } {
  const lines = csvText
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);

  if (lines.length < 2) {
    return { rows: [], errors: ['CSV file must include a header row and at least one data row.'] };
  }

  const splitCSVLine = (line: string): string[] => {
    const result: string[] = [];
    let current = '';
    let inQuotes = false;
    for (let i = 0; i < line.length; i++) {
      const char = line[i];
      if (char === '"') {
        inQuotes = !inQuotes;
      } else if (char === ',' && !inQuotes) {
        result.push(current.trim());
        current = '';
      } else {
        current += char;
      }
    }
    result.push(current.trim());
    return result;
  };

  const headers = splitCSVLine(lines[0]).map((h) => h.toLowerCase().replace(/[^a-z0-9]/g, ''));
  const findCol = (aliases: string[]) => headers.findIndex((h) => aliases.some((a) => h.includes(a)));

  const polIdx = findCol(['policynumber', 'policyno', 'policy']);
  const clientIdx = findCol(['clientname', 'client', 'policyholder', 'name']);
  const insurerIdx = findCol(['insurer', 'company']);
  const premIdx = findCol(['premium', 'amount']);
  const expIdx = findCol(['expiry', 'duedate', 'date']);
  const statusIdx = findCol(['status']);

  const errors: string[] = [];
  if (polIdx === -1) errors.push('Missing required column: PolicyNumber');
  if (clientIdx === -1) errors.push('Missing required column: ClientName');
  if (errors.length > 0) return { rows: [], errors };

  const rows: ParsedCSVRow[] = [];
  for (let i = 1; i < lines.length; i++) {
    const cols = splitCSVLine(lines[i]);
    const policyNumber = cols[polIdx] || '';
    const clientName = cols[clientIdx] || '';
    const insurerName = insurerIdx >= 0 ? cols[insurerIdx] || 'Unknown Insurer' : 'Imported Insurer';
    const rawPrem = premIdx >= 0 ? cols[premIdx]?.replace(/[^0-9.]/g, '') : '0';
    const premium = Number(rawPrem) || 0;
    const expiryDate = expIdx >= 0 ? cols[expIdx] || DEMO_TODAY : DEMO_TODAY;
    const status = statusIdx >= 0 ? cols[statusIdx] : undefined;

    if (!policyNumber && !clientName) {
      errors.push(`Row ${i + 1}: Skipped because both PolicyNumber and ClientName are empty.`);
      continue;
    }
    rows.push({ policyNumber, clientName, insurerName, premium, expiryDate, status });
  }

  return { rows, errors };
}

export function getTimestampNow(): string {
  const d = new Date();
  const yyyy = d.getFullYear();
  const mm = String(d.getMonth() + 1).padStart(2, '0');
  const dd = String(d.getDate()).padStart(2, '0');
  const hh = String(d.getHours()).padStart(2, '0');
  const min = String(d.getMinutes()).padStart(2, '0');
  return `${yyyy}-${mm}-${dd} ${hh}:${min}`;
}
