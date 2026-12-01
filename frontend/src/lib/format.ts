export const fmtQtd = (v: number | string | null | undefined, un?: string) => {
  const n = Number(v ?? 0);
  const casas = un === 'KG' || un === 'LT' ? 3 : Number.isInteger(n) ? 0 : 3;
  return n.toLocaleString('pt-BR', { minimumFractionDigits: casas === 3 && !Number.isInteger(n) ? 3 : 0, maximumFractionDigits: casas });
};

export const fmtMoeda = (v: number | string | null | undefined) =>
  Number(v ?? 0).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });

export const fmtData = (v: string | Date | null | undefined, comHora = true) => {
  if (!v) return '—';
  const d = new Date(v);
  return comHora
    ? d.toLocaleString('pt-BR', { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' })
    : d.toLocaleDateString('pt-BR');
};

export const fmtCnpj = (c: string) =>
  c?.length === 14 ? c.replace(/^(\d{2})(\d{3})(\d{3})(\d{4})(\d{2})$/, '$1.$2.$3/$4-$5') : c;

export const onlyDigits = (s: string) => s.replace(/\D/g, '');

/** Data local no formato yyyy-mm-dd (para inputs type=date). */
export const isoDate = (d: Date) => {
  const off = d.getTimezoneOffset();
  return new Date(d.getTime() - off * 60000).toISOString().slice(0, 10);
};

export const isCritico = (p: { estoque_atual: number | string; estoque_minimo: number | string; ativo?: number }) =>
  (p.ativo === undefined || Number(p.ativo) === 1) && Number(p.estoque_atual) <= Number(p.estoque_minimo);
