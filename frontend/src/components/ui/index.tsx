import { useEffect, type ButtonHTMLAttributes, type ReactNode } from 'react';
import { Loader2, X } from 'lucide-react';

/* ------------------------------------------------------------------ Button */
type Variant = 'primary' | 'accent' | 'outline' | 'ghost' | 'danger';
const variants: Record<Variant, string> = {
  primary: 'bg-brand text-white shadow-[0_1px_0_rgb(255_255_255/0.15)_inset,0_6px_14px_-6px_rgb(30_91_67/0.6)] hover:bg-brand-hover',
  accent: 'bg-accent text-white shadow-[0_1px_0_rgb(255_255_255/0.18)_inset,0_6px_14px_-6px_rgb(226_85_58/0.6)] hover:bg-accent-hover',
  outline: 'border border-line bg-surface text-ink hover:border-ink/25 hover:bg-app',
  ghost: 'text-ink-soft hover:bg-ink/5 hover:text-ink',
  danger: 'bg-danger text-white hover:brightness-95',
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
  const sizes = { sm: 'h-8 px-3 text-xs rounded-lg', md: 'h-10 px-4 text-sm rounded-xl', lg: 'h-12 px-6 text-[15px] rounded-xl' };
  return (
    <button
      {...rest}
      disabled={disabled || loading}
      className={`inline-flex items-center justify-center gap-2 font-bold transition-all active:translate-y-px disabled:cursor-not-allowed disabled:opacity-50 disabled:shadow-none ${sizes[size]} ${variants[variant]} ${className}`}
    >
      {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : icon}
      {children}
    </button>
  );
}

/* -------------------------------------------------------------------- Card */
export function Card({ children, className = '' }: { children: ReactNode; className?: string }) {
  return <div className={`rounded-2xl border border-line/80 bg-surface shadow-card ${className}`}>{children}</div>;
}

/* ------------------------------------------------------------------- Badge */
export type Tone = 'ok' | 'warn' | 'danger' | 'sale' | 'neutral' | 'brand' | 'accent';
const tones: Record<Tone, [string, string]> = {
  ok: ['bg-ok-soft text-ok', 'bg-ok'],
  warn: ['bg-warn-soft text-warn', 'bg-warn-line'],
  danger: ['bg-danger-soft text-danger', 'bg-danger'],
  sale: ['bg-sale-soft text-sale', 'bg-sale'],
  neutral: ['bg-ink/5 text-ink-soft', 'bg-ink-soft/50'],
  brand: ['bg-brand-soft text-brand', 'bg-brand'],
  accent: ['bg-accent-soft text-accent-hover', 'bg-accent'],
};
export function Badge({ tone = 'neutral', children }: { tone?: Tone; children: ReactNode }) {
  const [box, dot] = tones[tone];
  return (
    <span className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[11px] leading-none font-bold whitespace-nowrap ${box}`}>
      <i className={`h-1.5 w-1.5 rounded-full ${dot}`} aria-hidden />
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

export const motivoTone: Record<string, Tone> = { VENDA: 'sale', AVARIA: 'danger', VENCIMENTO: 'danger' };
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
    <div className="fade-up mb-7 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
      <div className="flex items-center gap-4">
        {icon && (
          <div className="grid h-12 w-12 shrink-0 place-items-center rounded-2xl bg-forest text-mustard shadow-lift [&>svg]:h-5 [&>svg]:w-5">
            {icon}
          </div>
        )}
        <div>
          <h1 className="text-[28px] leading-tight font-semibold">{title}</h1>
          {subtitle && <p className="mt-0.5 text-sm text-ink-soft">{subtitle}</p>}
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
    <div className="fixed inset-0 z-50 flex items-start justify-center overflow-y-auto bg-forest/45 p-4 pt-[8vh] backdrop-blur-sm">
      <div
        role="dialog"
        aria-modal="true"
        aria-label={title}
        className={`fade-up w-full ${wide ? 'max-w-3xl' : 'max-w-lg'} overflow-hidden rounded-3xl border border-line bg-surface shadow-lift`}
      >
        <div className="flex items-center justify-between border-b border-line px-6 py-4">
          <h2 className="text-xl font-semibold">{title}</h2>
          <button onClick={onClose} className="rounded-full p-1.5 text-ink-soft hover:bg-ink/5" aria-label="Fechar">
            <X className="h-5 w-5" />
          </button>
        </div>
        <div className="px-6 py-5">{children}</div>
        {footer && <div className="flex justify-end gap-2 border-t border-line bg-app/60 px-6 py-3.5">{footer}</div>}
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
      {hint && <span className="mt-1.5 block text-xs text-ink-soft">{hint}</span>}
    </label>
  );
}

export function Spinner({ label = 'Carregando…' }: { label?: string }) {
  return (
    <div className="flex items-center justify-center gap-2 py-12 text-sm text-ink-soft">
      <Loader2 className="h-5 w-5 animate-spin text-accent" /> {label}
    </div>
  );
}

export function EmptyState({ icon, title, text }: { icon?: ReactNode; title: string; text?: string }) {
  return (
    <div className="flex flex-col items-center justify-center gap-2 px-6 py-14 text-center">
      {icon && <div className="mb-1 grid h-16 w-16 place-items-center rounded-full bg-mustard-soft text-warn [&>svg]:h-8 [&>svg]:w-8">{icon}</div>}
      <p className="font-display text-lg font-semibold text-ink">{title}</p>
      {text && <p className="max-w-sm text-sm text-ink-soft">{text}</p>}
    </div>
  );
}

export function Alert({ tone = 'danger', children }: { tone?: 'danger' | 'warn' | 'ok'; children: ReactNode }) {
  const map = {
    danger: 'border-danger-line/60 bg-danger-soft text-[#8f2a1c]',
    warn: 'border-warn-line/70 bg-warn-soft text-[#7a5306]',
    ok: 'border-ok/30 bg-ok-soft text-[#1d5e3b]',
  };
  return <div className={`rounded-xl border px-4 py-3 text-sm font-medium ${map[tone]}`}>{children}</div>;
}

/** Valor numérico em fonte mono (saldos, códigos, CNPJ). */
export function Mono({ children, className = '' }: { children: ReactNode; className?: string }) {
  return <span className={`font-mono tabular-nums ${className}`}>{children}</span>;
}
