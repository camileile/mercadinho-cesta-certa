export type StatusValue = '' | '1' | '0';

export default function StatusFilter({ value, onChange }: { value: StatusValue; onChange: (v: StatusValue) => void }) {
  const opts: { v: StatusValue; l: string }[] = [
    { v: '1', l: 'Ativos' },
    { v: '0', l: 'Inativos' },
    { v: '', l: 'Todos' },
  ];
  return (
    <div className="inline-flex rounded-lg border border-line bg-slate-50 p-0.5" role="group" aria-label="Filtrar por status">
      {opts.map((o) => (
        <button
          key={o.v}
          type="button"
          onClick={() => onChange(o.v)}
          className={`rounded-md px-3 py-1.5 text-xs font-semibold transition-colors ${
            value === o.v ? 'bg-white text-ink shadow-sm' : 'text-ink-soft hover:text-ink'
          }`}
        >
          {o.l}
        </button>
      ))}
    </div>
  );
}
