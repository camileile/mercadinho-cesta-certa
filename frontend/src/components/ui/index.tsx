import { useEffect, type ButtonHTMLAttributes, type ReactNode } from 'react';
import { Loader2, X } from 'lucide-react';

/* ------------------------------------------------------------------ Button */
type Variant = 'primary' | 'accent' | 'outline' | 'ghost' | 'danger';
const variants: Record<Variant, string> = {
  primary: 'bg-brand text-white hover:bg-brand-hover shadow-sm',
  accent: 'bg-accent text-white hover:bg-accent-hover shadow-sm',
  outline: 'border border-line bg-surface text-ink hover:bg-slate-50',
  ghost: 'text-ink-soft hover:bg-slate-100 hover:text-ink',
  danger: 'bg-danger text-white hover:bg-red-700 shadow-sm',
};

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: Variant;
  size?: 'sm' | 'md' | 'lg';
  loading?: boolean;
  icon?: ReactNode;
}

export function Button({
  variant = 'primary',
  size = 'md',
  loading,
  icon,
  children,
  className = '',
  disabled,
  ...rest
}: ButtonProps) {
  const sizes = { sm: 'h-8 px-3 text-xs', md: 'h-10 px-4 text-sm', lg: 'h-12 px-5 text-base' };
  return (
    <button
      {...rest}
      disabled={disabled || loading}
      className={`inline-flex items-center justify-center gap-2 rounded-lg font-semibold transition-colors disabled:cursor-not-allowed disabled:opacity-60 ${sizes[size]} ${variants[variant]} ${className}`}
    >
      {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : icon}
      {children}
    </button>
  );
}

/* -------------------------------------------------------------------- Card */
export function Card({ children, className = '' }: { children: ReactNode; className?: string }) {
  return <div className={`rounded-xl border border-line bg-surface shadow-sm ${className}`}>{children}</div>;
}

/* ------------------------------------------------------------------- Badge */
export type Tone = 'ok' | 'warn' | 'danger' | 'sale' | 'neutral' | 'brand' | 'accent';
const tones: Record<Tone, string> = {
  ok: 'bg-ok-soft text-ok',
  warn: 'bg-warn-soft text-warn ring-1 ring-warn-line/60',
  danger: 'bg-danger-soft text-danger ring-1 ring-danger-line/50',
  sale: 'bg-sale-soft text-sale',
  neutral: 'bg-slate-100 text-ink-soft',
  brand: 'bg-brand-soft text-brand',
  accent: 'bg-accent-soft text-accent',
};
export function Badge({ tone = 'neutral', children }: { tone?: Tone; children: ReactNode }) {
  return (
    <span className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-semibold ${tones[tone]}`}>
      {children}
    </span>
  );
}

export function AtivoBadge({ ativo }: { ativo: number | boolean }) {
  return ativo ? <Badge tone="ok">Ativo</Badge> : <Badge tone="neutral">Inativo</Badge>;
}

/** RF10 — status de estoque: âmbar quando estoque_atual <= estoque_minimo. */
export function EstoqueBadge({ atual, minimo, ativo = 1 }: { atual: number; minimo: number; ativo?: number }) {
  if (!ativo) return <Badge tone="neutral">Inativo</Badge>;
  if (Number(atual) <= 0) return <Badge tone="danger">Sem estoque</Badge>;
  if (Number(atual) <= Number(minimo)) return <Badge tone="warn">Estoque mínimo</Badge>;
  return <Badge tone="ok">Normal</Badge>;
}

export const motivoTone:Record<string, Tone> = { VENDA: 'sale', AVARIA: 'danger', VENCIMENTO: 'danger' };
export const motivoLabel: Record<string, string> = { VENDA: 'Venda', AVARIA: 'Avaria', VENCIMENTO: 'Vencimento' };

export function MotivoBadge({ motivo }: { motivo: string }) {
  return <Badge tone={motivoTone[motivo] ?? 'neutral'}>{motivoLabel[motivo] ?? motivo}</Badge>;
}

/* -------------------------------------------------------------- PageHeader */
export function PageHeader({
  title,
  subtitle,
  actions,
  icon,
}: {
  title: string;
  subtitle?: string;
  actions?: ReactNode;
  icon?: ReactNode;
}) {
  return (
    <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
      <div className="flex items-center gap-3">
        {icon && <div className="grid h-11 w-11 place-items-center rounded-xl bg-brand-soft text-brand">{icon}</div>}
        <div>
          <h1 className="text-2xl font-bold tracking-tight">{title}</h1>
          {subtitle && <p className="text-sm text-ink-soft">{subtitle}</p>}
        </div>
      </div>
      {actions && <div className="no-print flex flex-wrap gap-2">{actions}</div>}
    </div>
  );
}

/* ------------------------------------------------------------------- Modal */
export function Modal({
  open,
  title,
  onClose,
  children,
  footer,
  wide,
}: {
  open: boolean;
  title: string;
  onClose: () => void;
  children: ReactNode;
  footer?: ReactNode;
  wide?: boolean;
}) {
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  if (!open) return null;
  return (
    <div className="fixed inset-0 z-50 flex items-start justify-center overflow-y-auto bg-slate-900/40 p-4 pt-[8vh] backdrop-blur-[2px]">
      <div
        role="dialog"
        aria-modal="true"
        aria-label={title}
        className={`w-full ${wide ? 'max-w-3xl' : 'max-w-lg'} rounded-2xl border border-line bg-surface shadow-xl`}
      >
        <div className="flex items-center justify-between border-b border-line px-5 py-4">
          <h2 className="text-lg font-bold">{title}</h2>
          <button onClick={onClose} className="rounded-lg p-1 text-ink-soft hover:bg-slate-100" aria-label="Fechar">
            <X className="h-5 w-5" />
          </button>
        </div>
        <div className="px-5 py-4">{children}</div>
        {footer && <div className="flex justify-end gap-2 border-t border-line px-5 py-3">{footer}</div>}
      </div>
    </div>
  );
}

/* ------------------------------------------------------------ Field / misc */
export function Field({ label, children, hint }: { label: string; children: ReactNode; hint?: string }) {
  return (
    <label className="block">
      <span className="label">{label}</span>
      {children}
      {hint && <span className="mt-1 block text-xs text-ink-soft">{hint}</span>}
    </label>
  );
}

export function Spinner({ label = 'Carregando…' }: { label?: string }) {
  return (
    <div className="flex items-center justify-center gap-2 py-10 text-sm text-ink-soft">
      <Loader2 className="h-5 w-5 animate-spin text-brand" /> {label}
    </div>
  );
}

export function EmptyState({ icon, title, text }: { icon?: ReactNode; title: string; text?: string }) {
  return (
    <div className="flex flex-col items-center justify-center gap-2 py-12 text-center">
      {icon && <div className="text-slate-300">{icon}</div>}
      <p className="font-display font-semibold text-ink">{title}</p>
      {text && <p className="max-w-sm text-sm text-ink-soft">{text}</p>}
    </div>
  );
}

export function Alert({ tone = 'danger', children }: { tone?: 'danger' | 'warn' | 'ok'; children: ReactNode }) {
  const map = {
    danger: 'border-danger-line bg-danger-soft text-red-800',
    warn: 'border-warn-line bg-warn-soft text-amber-800',
    ok: 'border-green-300 bg-ok-soft text-green-800',
  };
  return <div className={`rounded-lg border px-4 py-3 text-sm ${map[tone]}`}>{children}</div>;
}

/** Valor numérico em fonte mono (saldos, códigos, CNPJ). */
export function Mono({ children, className = '' }: { children: ReactNode; className?: string }) {
  return <span className={`font-mono tabular-nums ${className}`}>{children}</span>;
}
