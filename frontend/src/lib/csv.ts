export interface CsvColumn<T> {
  header: string;
  value: (row: T) => string | number | null | undefined;
}

const esc = (v: unknown) => {
  if (v === null || v === undefined) return '';
  const s = typeof v === 'number' ? v.toLocaleString('pt-BR', { maximumFractionDigits: 3, useGrouping: false }) : String(v);
  return /[;"\n\r]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
};

/** RF22 — exporta CSV compatível com Excel pt-BR (separador ";" e BOM UTF-8). */
export function downloadCsv<T>(nome: string, rows: T[], cols: CsvColumn<T>[]) {
  const linhas = [cols.map((c) => esc(c.header)).join(';'), ...rows.map((r) => cols.map((c) => esc(c.value(r))).join(';'))];
  const blob = new Blob(['﻿' + linhas.join('\r\n')], { type: 'text/csv;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `${nome}-${new Date().toISOString().slice(0, 10)}.csv`;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}
