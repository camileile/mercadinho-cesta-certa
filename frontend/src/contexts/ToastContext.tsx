import { createContext, useCallback, useContext, useState, type ReactNode } from 'react';
import { AlertTriangle, CheckCircle2, XCircle } from 'lucide-react';

type Kind = 'ok' | 'error' | 'warn';
interface Toast {
  id: number;
  kind: Kind;
  text: string;
}

const Ctx = createContext<(kind: Kind, text: string) => void>(() => {});

export function ToastProvider({ children }: { children: ReactNode }) {
  const [toasts, setToasts] = useState<Toast[]>([]);
  const push = useCallback((kind: Kind, text: string) => {
    const id = Date.now() + Math.random();
    setToasts((t) => [...t, { id, kind, text }]);
    setTimeout(() => setToasts((t) => t.filter((x) => x.id !== id)), kind === 'error' ? 6000 : 3500);
  }, []);

  const style: Record<Kind, string> = {
    ok: 'border-green-300 bg-white text-green-800',
    error: 'border-danger-line bg-danger-soft text-red-800',
    warn: 'border-warn-line bg-warn-soft text-amber-900',
  };
  const icon: Record<Kind, ReactNode> = {
    ok: <CheckCircle2 className="h-5 w-5 shrink-0 text-ok" />,
    error: <XCircle className="h-5 w-5 shrink-0 text-danger" />,
    warn: <AlertTriangle className="h-5 w-5 shrink-0 text-warn" />,
  };

  return (
    <Ctx.Provider value={push}>
      {children}
      <div className="no-print fixed right-4 bottom-4 z-[60] flex w-[min(92vw,380px)] flex-col gap-2" aria-live="polite">
        {toasts.map((t) => (
          <div key={t.id} className={`flex items-start gap-3 rounded-xl border px-4 py-3 text-sm shadow-lg ${style[t.kind]}`}>
            {icon[t.kind]}
            <span>{t.text}</span>
          </div>
        ))}
      </div>
    </Ctx.Provider>
  );
}

export const useToast = () => useContext(Ctx);
