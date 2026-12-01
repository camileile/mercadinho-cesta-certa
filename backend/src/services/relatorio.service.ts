import { relatorioRepository, type HistoricoFiltro, type Periodo } from '../repositories/relatorio.repository';

const diasAtras = (n: number) => {
  const d = new Date();
  d.setDate(d.getDate() - n);
  return d.toISOString().slice(0, 10);
};

export const relatorioService = {
  /** Painel principal: KPIs + alertas (RF10) + perdas por vencimento (RF11) + série diária. */
  async dashboard() {
    const [kpis, alertas, perdas, serie, recentes] = await Promise.all([
      relatorioRepository.kpis(),
      relatorioRepository.alertas(),
      relatorioRepository.perdasVencimento({ data_inicio: diasAtras(89) }),
      relatorioRepository.serieDiaria(14),
      relatorioRepository.historico({ limit: 8 }),
    ]);
    return { kpis, alertas, perdas_vencimento: perdas, serie, recentes };
  },

  alertas: () => relatorioRepository.alertas(),
  perdasVencimento: (p: Periodo) => relatorioRepository.perdasVencimento(p),
  historico: (f: HistoricoFiltro) => relatorioRepository.historico(f),
  posicaoEstoque: (criticos: boolean) => relatorioRepository.posicaoEstoque(criticos),
  comprasPorFornecedor: (p: Periodo) => relatorioRepository.comprasPorFornecedor(p),
  saidasPorMotivo: (p: Periodo) => relatorioRepository.saidasPorMotivo(p),
};
