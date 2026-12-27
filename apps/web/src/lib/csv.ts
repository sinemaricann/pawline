// CSV dışa aktarma. Türkçe Excel'in doğrudan açabilmesi için noktalı virgül
// ayırıcı ve UTF-8 BOM kullanılır.

type Cell = string | number | undefined | null;

function escape(v: Cell): string {
  if (v == null) return '';
  const s =
    typeof v === 'number'
      ? v.toLocaleString('tr-TR', { useGrouping: false, maximumFractionDigits: 2 })
      : v;
  return /[";\n\r]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
}

export function toCsv(headers: string[], rows: Cell[][]): string {
  return [headers, ...rows].map((r) => r.map(escape).join(';')).join('\r\n');
}

export function downloadCsv(filename: string, headers: string[], rows: Cell[][]) {
  const blob = new Blob(['﻿' + toCsv(headers, rows)], { type: 'text/csv;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
