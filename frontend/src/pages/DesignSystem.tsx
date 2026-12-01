import { Palette, Plus, Minus } from 'lucide-react';
import LogoCestaCerta from '../components/brand/LogoCestaCerta';
import { Badge, Button, Card, Field, MotivoBadge, Mono, PageHeader } from '../components/ui';

const swatches = [
  { nome: 'Verde Folha (primária)', hex: '#15803D', cls: 'bg-brand' },
  { nome: 'Verde hover', hex: '#166534', cls: 'bg-brand-hover' },
  { nome: 'Verde suave', hex: '#DCFCE7', cls: 'bg-brand-soft' },
  { nome: 'Laranja Cesta (destaque)', hex: '#EA580C', cls: 'bg-accent' },
  { nome: 'Laranja hover', hex: '#C2410C', cls: 'bg-accent-hover' },
  { nome: 'Laranja suave', hex: '#FFEDD5', cls: 'bg-accent-soft' },
  { nome: 'Fundo da aplicação', hex: '#F8FAFC', cls: 'bg-app border border-line' },
  { nome: 'Texto principal', hex: '#0F172A', cls: 'bg-ink' },
  { nome: 'Texto secundário', hex: '#475569', cls: 'bg-ink-soft' },
];

/** Vitrine do Design System "Frescor de Bairro & Agilidade Operacional". */
export default function DesignSystem() {
  return (
    <div className="space-y-6">
      <PageHeader icon={<Palette />} title="Design System" subtitle="Frescor de Bairro & Agilidade Operacional" />

      <Card className="flex flex-wrap items-center gap-10 p-6">
        <LogoCestaCerta size={56} />
        <div className="rounded-xl bg-brand p-4">
          <LogoCestaCerta size={44} inverted />
        </div>
      </Card>

      <Card className="p-6">
        <h2 className="mb-4 text-lg font-bold">Paleta</h2>
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-5">
          {swatches.map((s) => (
            <div key={s.hex}>
              <div className={`h-16 rounded-lg ${s.cls}`} />
              <p className="mt-2 text-xs font-semibold">{s.nome}</p>
              <Mono className="text-xs text-ink-soft">{s.hex}</Mono>
            </div>
          ))}
        </div>
      </Card>

      <div className="grid gap-6 lg:grid-cols-2">
        <Card className="space-y-4 p-6">
          <h2 className="text-lg font-bold">Botões & status</h2>
          <div className="flex flex-wrap gap-2">
            <Button icon={<Plus className="h-4 w-4" />}>Confirmar Entrada</Button>
            <Button variant="accent" icon={<Minus className="h-4 w-4" />}>Nova Saída</Button>
            <Button variant="outline">Cancelar</Button>
            <Button variant="danger">Inativar</Button>
          </div>
          <div className="flex flex-wrap gap-2">
            <Badge tone="ok">Estoque normal</Badge>
            <Badge tone="warn">Estoque mínimo</Badge>
            <MotivoBadge motivo="VENDA" />
            <MotivoBadge motivo="AVARIA" />
            <MotivoBadge motivo="VENCIMENTO" />
          </div>
        </Card>
        <Card className="space-y-4 p-6">
          <h2 className="text-lg font-bold">Tipografia</h2>
          <p className="font-display text-3xl font-extrabold">Plus Jakarta Sans — KPIs 1.284</p>
          <p className="text-sm">Inter — formulários e tabelas com alta legibilidade sob a luz da loja.</p>
          <Mono className="text-sm">7891000100103 · 11.222.333/0001-81 · NF-000101</Mono>
          <Field label="Código de barras">
            <input className="input font-mono" placeholder="Bipe ou digite o código…" />
          </Field>
        </Card>
      </div>
    </div>
  );
}
