import { forwardRef, useEffect, useImperativeHandle, useRef, useState, type KeyboardEvent } from 'react';
import { Loader2, ScanBarcode } from 'lucide-react';
import { useDebounced } from '../hooks/useFetch';
import { api } from '../lib/api';
import { fmtQtd, isCritico } from '../lib/format';
import type { Produto } from '../lib/types';
import { Mono } from './ui';

export interface ProductPickerHandle {
  focus: () => void;
}

/**
 * Busca por código de barras ou nome com foco automático (RNF03).
 * Leitor de código de barras: bipar + Enter adiciona o item imediatamente.
 */
const ProductPicker = forwardRef<ProductPickerHandle, { onPick: (p: Produto) => void; placeholder?: string }>(
  function ProductPicker({ onPick, placeholder }, ref) {
    const inputRef = useRef<HTMLInputElement>(null);
    const [texto, setTexto] = useState('');
    const [lista, setLista] = useState<Produto[]>([]);
    const [idx, setIdx] = useState(0);
    const [loading, setLoading] = useState(false);
    const [aviso, setAviso] = useState('');
    const q = useDebounced(texto.trim(), 150);

    useImperativeHandle(ref, () => ({ focus: () => inputRef.current?.focus() }));

    useEffect(() => {
      if (!q) {
        setLista([]);
        return;
      }
      let vivo = true;
      setLoading(true);
      api
        .get<Produto[]>('/produtos', { busca: q, ativo: 1, limit: 8 })
        .then((r) => {
          if (vivo) {
            setLista(r);
            setIdx(0);
          }
        })
        .catch(() => vivo && setLista([]))
        .finally(() => vivo && setLoading(false));
      return () => {
        vivo = false;
      };
    }, [q]);

    const escolher = (p: Produto) => {
      onPick(p);
      setTexto('');
      setLista([]);
      setAviso('');
      inputRef.current?.focus();
    };

    async function onKeyDown(e: KeyboardEvent<HTMLInputElement>) {
      if (e.key === 'ArrowDown') {
        e.preventDefault();
        setIdx((i) => Math.min(i + 1, lista.length - 1));
      } else if (e.key === 'ArrowUp') {
        e.preventDefault();
        setIdx((i) => Math.max(i - 1, 0));
      } else if (e.key === 'Escape') {
        setTexto('');
        setLista([]);
      } else if (e.key === 'Enter') {
        e.preventDefault();
        const t = texto.trim();
        if (!t) return;
        // Código de barras completo (leitor): busca exata imediata, sem esperar o debounce.
        if (/^\d{8,14}$/.test(t)) {
          try {
            const p = await api.get<Produto>(`/produtos/codigo/${t}`);
            if (!p.ativo) {
              setAviso(`"${p.nome}" está inativo e não pode ser movimentado.`);
              return;
            }
            return escolher(p);
          } catch {
            setAviso(`Nenhum produto ativo com o código ${t}.`);
            return;
          }
        }
        if (lista[idx]) escolher(lista[idx]);
      }
    }

    return (
      <div className="relative">
        <ScanBarcode className="pointer-events-none absolute top-1/2 left-3 h-5 w-5 -translate-y-1/2 text-brand" />
        <input
          ref={inputRef}
          autoFocus
          className="input h-12 pl-11 font-mono text-base"
          placeholder={placeholder ?? 'Bipe o código de barras ou digite o nome do produto e tecle Enter'}
          value={texto}
          onChange={(e) => {
            setTexto(e.target.value);
            setAviso('');
          }}
          onKeyDown={onKeyDown}
          aria-label="Buscar produto por código de barras ou nome"
          autoComplete="off"
        />
        {loading && <Loader2 className="absolute top-1/2 right-3 h-4 w-4 -translate-y-1/2 animate-spin text-ink-soft" />}
        {aviso && <p className="mt-1 text-xs font-medium text-danger">{aviso}</p>}
        {lista.length > 0 && (
          <ul className="absolute z-20 mt-1 max-h-80 w-full overflow-auto rounded-xl border border-line bg-surface py-1 shadow-lg" role="listbox">
            {lista.map((p, i) => (
              <li key={p.id_produto} role="option" aria-selected={i === idx}>
                <button
                  type="button"
                  onMouseEnter={() => setIdx(i)}
                  onClick={() => escolher(p)}
                  className={`flex w-full items-center justify-between gap-3 px-4 py-2 text-left ${i === idx ? 'bg-brand-soft' : ''}`}
                >
                  <span>
                    <span className="block text-sm font-medium">{p.nome}</span>
                    <Mono className="text-xs text-ink-soft">{p.codigo_barras}</Mono>
                  </span>
                  <span className={`text-right text-xs ${isCritico(p) ? 'text-warn' : 'text-ink-soft'}`}>
                    Saldo <Mono className="font-semibold">{fmtQtd(p.estoque_atual, p.unidade_medida)}</Mono> {p.unidade_medida}
                  </span>
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>
    );
  },
);

export default ProductPicker;
