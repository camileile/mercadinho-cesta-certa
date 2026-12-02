interface LogoProps {
  /** Mostra o nome ao lado do símbolo. */
  withText?: boolean;
  /** Tamanho do símbolo em px. */
  size?: number;
  /** Variante para fundos escuros (verde-floresta). */
  inverted?: boolean;
  className?: string;
}

/**
 * Símbolo "Feira Viva": cesta creme com o check de precisão, carregando um tomate,
 * um limão-siciliano e um broto — frescor de bairro com conferência certa.
 */
export function LogoIcon({ size = 40, inverted = false }: { size?: number; inverted?: boolean }) {
  const bg = inverted ? '#F7F3EC' : '#12352A';
  const basket = inverted ? '#12352A' : '#F7F3EC';
  const check = inverted ? '#F2B33D' : '#1E5B43';
  return (
    <svg width={size} height={size} viewBox="0 0 64 64" role="img" aria-label="Símbolo Mercadinho Cesta Certa" xmlns="http://www.w3.org/2000/svg">
      <rect width="64" height="64" rx="18" fill={bg} />
      <circle cx="25" cy="24" r="8.5" fill="#E2553A" />
      <circle cx="39" cy="25.5" r="7" fill="#F2B33D" />
      <path d="M25 15.5c1.8-4 5.6-5.4 9-4.6-1.2 3.6-4.8 5.4-9 4.6Z" fill="#7BC47F" />
      <path d="M11 31h42l-3.8 16.4A6 6 0 0 1 43.4 52H20.6a6 6 0 0 1-5.8-4.6Z" fill={basket} />
      <path d="M15.5 38.5h33M17.2 45h29.6" stroke={bg} strokeWidth="2.4" strokeLinecap="round" opacity=".22" />
      <path d="M23.5 40.5l5.5 5.2 11.5-11" fill="none" stroke={check} strokeWidth="4.2" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

export default function LogoCestaCerta({ withText = true, size = 40, inverted = false, className = '' }: LogoProps) {
  return (
    <div className={`flex items-center gap-3 ${className}`}>
      <LogoIcon size={size} inverted={inverted} />
      {withText && (
        <div className="leading-none">
          <div className={`text-[10px] font-bold tracking-[0.22em] uppercase ${inverted ? 'text-mustard' : 'text-accent'}`}>
            Mercadinho
          </div>
          <div
            className={`mt-1 font-display text-[19px] font-semibold tracking-tight whitespace-nowrap ${inverted ? 'text-app' : 'text-ink'}`}
          >
            Cesta <em className={`font-medium ${inverted ? 'text-mustard' : 'text-brand'}`}>Certa</em>
          </div>
        </div>
      )}
    </div>
  );
}
