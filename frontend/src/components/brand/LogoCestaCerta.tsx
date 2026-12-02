interface LogoProps {
  /** Mostra o nome "Mercadinho Cesta Certa" ao lado do ícone. */
  withText?: boolean;
  /** Tamanho do ícone em px. */
  size?: number;
  /** Variante de cor para fundos escuros. */
  inverted?: boolean;
  className?: string;
}

/**
 * Logotipo vetorial do Mercadinho Cesta Certa.
 * Cesta de compras estilizada com um "check" de precisão e uma folha de frescor.
 */
export function LogoIcon({ size = 40, inverted = false }: { size?: number; inverted?: boolean }) {
  const bg = inverted ? '#FFFFFF' : '#15803D';
  const fg = inverted ? '#15803D' : '#FFFFFF';
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 64 64"
      role="img"
      aria-label="Ícone Mercadinho Cesta Certa"
      xmlns="http://www.w3.org/2000/svg"
    >
      <rect width="64" height="64" rx="16" fill={bg} />
      {/* alça da cesta */}
      <path d="M20 26a12 12 0 0 1 24 0" fill="none" stroke={fg} strokeWidth="4" strokeLinecap="round" />
      {/* corpo da cesta */}
      <path d="M12 26h40l-4.4 22.2A5 5 0 0 1 42.7 52H21.3a5 5 0 0 1-4.9-3.8Z" fill={fg} />
      {/* check de precisão */}
      <path
        d="M23 38.5l6 6 12-12"
        fill="none"
        stroke={bg}
        strokeWidth="4.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      {/* folha de frescor */}
      <path d="M44 9c6 0 9 4 9 9-6 0-9-4-9-9Z" fill="#EA580C" />
      <path d="M45.5 10.5 51 16.5" stroke={inverted ? '#FFEDD5' : '#FFEDD5'} strokeWidth="1.2" strokeLinecap="round" />
    </svg>
  );
}

export default function LogoCestaCerta({ withText = true, size = 40, inverted = false, className = '' }: LogoProps) {
  return (
    <div className={`flex items-center gap-3 ${className}`}>
      <LogoIcon size={size} inverted={inverted} />
      {withText && (
        <div className="leading-tight">
          <div className={`font-display text-[14px] font-extrabold tracking-tight whitespace-nowrap ${inverted ? 'text-white' : 'text-ink'}`}>
            Mercadinho <span className={inverted ? 'text-green-200' : 'text-brand'}>Cesta</span>{' '}
            <span className={inverted ? 'text-orange-300' : 'text-accent'}>Certa</span>
          </div>
          <div className={`text-[11px] font-medium tracking-wide uppercase ${inverted ? 'text-green-100' : 'text-ink-soft'}`}>
            Gestão de Estoque
          </div>
        </div>
      )}
    </div>
  );
}
