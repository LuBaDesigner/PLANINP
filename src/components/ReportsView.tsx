import React, { useState, useMemo } from 'react';
import {
  ProductionOrder,
  DayOccupancy,
  SectorCapacity,
  Employee,
  SectorKey,
  OrderStatus,
  PrintTechnique,
  ItemType,
  FabricType,
  Priority,
} from '../types.ts';
import {
  formatBrazilianDate,
  formatShortDate,
  getDayOfWeekName,
  getTodayStr,
} from '../utils/dateUtils.ts';
import {
  FileBarChart2,
  Calendar,
  Clock,
  AlertTriangle,
  TrendingUp,
  Users,
  CheckCircle2,
  DollarSign,
  Printer,
  Download,
  Search,
  Filter,
  Flame,
  Layers,
  Scissors,
  ShieldAlert,
  ArrowUpRight,
  ChevronLeft,
  ChevronRight,
  Info,
  BarChart3,
  Activity,
  Zap,
} from 'lucide-react';

interface ReportsViewProps {
  orders: ProductionOrder[];
  occupancy60Days: DayOccupancy[];
  sectors: SectorCapacity[];
  employees: Employee[];
  systemDate: string;
  onOpenTimelineModal: (order: ProductionOrder) => void;
  onNavigateToCalendar?: (dateStr?: string) => void;
}

interface DayOvertimeForecast {
  date: string;
  dayOfWeek: string;
  isWeekend: boolean;
  totalOrders: number;
  totalPieces: number;
  dayOrders: ProductionOrder[];
  estimatedHours: number;
  regularAvailableHours: number;
  estimatedOvertimeHours: number;
  overtimeProbability: number; // 0 to 100%
  riskLevel: 'critical' | 'high' | 'medium' | 'low';
  bottleneckSectorKey?: SectorKey;
  bottleneckSectorName?: string;
  bottleneckPercentage: number;
  overloadReason: string;
  suggestedAction: string;
}

const MONTH_NAMES_PT = [
  'Janeiro',
  'Fevereiro',
  'Março',
  'Abril',
  'Maio',
  'Junho',
  'Julho',
  'Agosto',
  'Setembro',
  'Outubro',
  'Novembro',
  'Dezembro',
];

export const ReportsView: React.FC<ReportsViewProps> = ({
  orders,
  occupancy60Days,
  sectors,
  employees,
  systemDate,
  onOpenTimelineModal,
  onNavigateToCalendar,
}) => {
  // Mês selecionado no formato YYYY-MM
  const initialMonth = (systemDate || getTodayStr()).slice(0, 7);
  const [selectedMonth, setSelectedMonth] = useState<string>(initialMonth);
  const [searchQuery, setSearchQuery] = useState('');
  const [techniqueFilter, setTechniqueFilter] = useState<string>('ALL');
  const [statusFilter, setStatusFilter] = useState<string>('ALL');
  const [riskFilter, setRiskFilter] = useState<'ALL' | 'CRITICAL' | 'OVERTIME'>('ALL');
  const [activeTabSub, setActiveTabSub] = useState<'geral' | 'horas_extras' | 'servicos' | 'tecnicas'>('geral');

  // Mapeamento de setores
  const sectorsMap = useMemo(() => new Map(sectors.map((s) => [s.key, s])), [sectors]);

  // Lista de meses disponíveis nos pedidos ou na janela de 60 dias
  const availableMonths = useMemo(() => {
    const monthsSet = new Set<string>();
    // Da janela de 60 dias
    occupancy60Days.forEach((d) => {
      monthsSet.add(d.date.slice(0, 7));
    });
    // Dos pedidos
    orders.forEach((o) => {
      if (o.scheduledDate) monthsSet.add(o.scheduledDate.slice(0, 7));
      if (o.promisedDeadline) monthsSet.add(o.promisedDeadline.slice(0, 7));
    });
    monthsSet.add(initialMonth);

    return Array.from(monthsSet).sort();
  }, [occupancy60Days, orders, initialMonth]);

  // Navegar entre meses
  const handlePrevMonth = () => {
    const currentIndex = availableMonths.indexOf(selectedMonth);
    if (currentIndex > 0) {
      setSelectedMonth(availableMonths[currentIndex - 1]);
    } else {
      const [y, m] = selectedMonth.split('-').map(Number);
      const prevDate = new Date(y, m - 2, 1);
      const prevStr = `${prevDate.getFullYear()}-${String(prevDate.getMonth() + 1).padStart(2, '0')}`;
      setSelectedMonth(prevStr);
    }
  };

  const handleNextMonth = () => {
    const currentIndex = availableMonths.indexOf(selectedMonth);
    if (currentIndex >= 0 && currentIndex < availableMonths.length - 1) {
      setSelectedMonth(availableMonths[currentIndex + 1]);
    } else {
      const [y, m] = selectedMonth.split('-').map(Number);
      const nextDate = new Date(y, m, 1);
      const nextStr = `${nextDate.getFullYear()}-${String(nextDate.getMonth() + 1).padStart(2, '0')}`;
      setSelectedMonth(nextStr);
    }
  };

  // Nome formatado do mês selecionado
  const selectedMonthDisplay = useMemo(() => {
    const [y, m] = selectedMonth.split('-').map(Number);
    const monthName = MONTH_NAMES_PT[m - 1] || '';
    return `${monthName} de ${y}`;
  }, [selectedMonth]);

  // Pedidos pertencentes ao mês selecionado (por data agendada de produção)
  const monthOrders = useMemo(() => {
    return orders.filter((o) => o.scheduledDate && o.scheduledDate.startsWith(selectedMonth));
  }, [orders, selectedMonth]);

  // Capacidade de equipe ativa
  const activeEmployees = useMemo(() => employees.filter((e) => e.active), [employees]);
  const activeEmployeesCount = activeEmployees.length;

  // Análise diária detalhada e previsão de horas extras para o mês selecionado
  const monthDailyForecasts = useMemo<DayOvertimeForecast[]>(() => {
    // Buscar todos os dias do mês selecionado na janela de ocupação ou gerar os dias do mês
    const [year, month] = selectedMonth.split('-').map(Number);
    const daysInMonth = new Date(year, month, 0).getDate();

    const forecasts: DayOvertimeForecast[] = [];

    for (let dayNum = 1; dayNum <= daysInMonth; dayNum++) {
      const dateStr = `${year}-${String(month).padStart(2, '0')}-${String(dayNum).padStart(2, '0')}`;
      const dayDate = new Date(year, month - 1, dayNum);
      const dayOfWeekNum = dayDate.getDay();
      const isSun = dayOfWeekNum === 0;
      const isSat = dayOfWeekNum === 6;

      // Buscar no occupancy60Days se existir
      const existingOccupancy = occupancy60Days.find((d) => d.date === dateStr);

      const dayOrders = orders.filter((o) => o.scheduledDate === dateStr && o.status !== OrderStatus.CONCLUIDO);
      const totalOrders = dayOrders.length;
      const totalPieces = dayOrders.reduce((sum, o) => sum + o.quantityPieces, 0);

      // Carga horária disponível regular da equipe
      // Dias normais: 8h por colaborador ativo
      // Sábado: 4h por colaborador
      // Domingo: 0h (fábrica fechada)
      let regularHoursPerEmp = 8;
      if (isSun) regularHoursPerEmp = 0;
      else if (isSat) regularHoursPerEmp = 4;

      const regularAvailableHours = activeEmployeesCount * regularHoursPerEmp;

      // Horas demandadas estimadas
      let estimatedHours = existingOccupancy?.estimatedHours || 0;
      let overallPercentage = existingOccupancy?.overallPercentage || 0;
      let bottleneckSectorKey: SectorKey | undefined;
      let bottleneckSectorName: string | undefined;
      let maxSectorPercentage = 0;

      if (existingOccupancy) {
        Object.entries(existingOccupancy.sectors).forEach(([key, secData]) => {
          const sec = secData as { percentage: number; sectorName: string };
          if (sec && sec.percentage > maxSectorPercentage) {
            maxSectorPercentage = sec.percentage;
            bottleneckSectorKey = key as SectorKey;
            bottleneckSectorName = sec.sectorName;
          }
        });
      } else if (totalPieces > 0) {
        // Estimativa aproximada se estiver fora dos 60 dias
        estimatedHours = Math.round((totalPieces * 1.5) / 60);
        overallPercentage = Math.round((totalPieces / 500) * 100);
      }

      // Horas extras estimadas necessárias
      // Se horas demandadas > disponíveis, a diferença é hora extra
      // Além disso, se algum setor chave tiver carga > 100%, calculamos o tempo excedente daquele setor
      let estimatedOvertimeHours = 0;
      if (estimatedHours > regularAvailableHours) {
        estimatedOvertimeHours = Math.round((estimatedHours - regularAvailableHours) * 10) / 10;
      } else if (maxSectorPercentage > 100) {
        // Mesmo que a fábrica no geral tenha horas, um setor específico estourou a jornada
        const excessPercent = (maxSectorPercentage - 100) / 100;
        estimatedOvertimeHours = Math.round((excessPercent * 8) * 10) / 10;
      }

      // Cálculo de probabilidade de horas extras (0 a 100%)
      let overtimeProbability = 0;
      let overloadReason = 'Carga fabril dentro dos limites da jornada regular';
      let suggestedAction = 'Operação regular em horário normal de expediente.';

      if (isSun && totalPieces > 0) {
        overtimeProbability = 100;
        overloadReason = 'Pedidos agendados para domingo (fábrica parada por padrão)';
        suggestedAction = 'Remanejar pedidos para dia útil ou autorizar abertura de turno especial de domingo.';
      } else if (maxSectorPercentage > 100 || estimatedHours > regularAvailableHours) {
        overtimeProbability = Math.min(100, 90 + Math.min(10, Math.round((maxSectorPercentage - 100) / 5)));
        overloadReason = `Carga de ${maxSectorPercentage}% excede a capacidade regular do setor ${bottleneckSectorName || 'de produção'}`;
        suggestedAction = `Escalar equipe do setor ${bottleneckSectorName || 'afetado'} para cerca de ${estimatedOvertimeHours}h extras ou antecipar tarefas no dia anterior.`;
      } else if (maxSectorPercentage >= 85) {
        overtimeProbability = Math.round(70 + ((maxSectorPercentage - 85) / 15) * 18);
        overloadReason = `Setor ${bottleneckSectorName || 'crítico'} em alta tensão (${maxSectorPercentage}% de capacidade)`;
        suggestedAction = 'Monitorar abastecimento de tecido e corte pela manhã para evitar atrasos no final da tarde.';
      } else if (maxSectorPercentage >= 65) {
        overtimeProbability = Math.round(40 + ((maxSectorPercentage - 65) / 20) * 25);
        overloadReason = 'Carga moderada a alta, próxima do limite seguro';
        suggestedAction = 'Manter ritmo de produção padrão; baixo risco de horas extras se não houver retrabalho.';
      } else if (totalPieces > 0) {
        overtimeProbability = Math.round((maxSectorPercentage / 65) * 35);
        overloadReason = 'Carga confortável com margem operacional';
        suggestedAction = 'Dia com capacidade ociosa disponível para absorver adiantamento de outros lotes.';
      } else {
        overtimeProbability = 0;
        overloadReason = 'Sem produção agendada para esta data';
        suggestedAction = 'Capacidade 100% livre para encaixe de novos pedidos.';
      }

      // Se houver pedidos Super Urgentes, incrementa sensibilidade de hora extra
      const hasSuperUrgent = dayOrders.some((o) => o.priority === Priority.SUPER_URGENTE);
      if (hasSuperUrgent && totalPieces > 0 && overtimeProbability < 95) {
        overtimeProbability = Math.min(100, overtimeProbability + 15);
        overloadReason += ' | Contém pedido classificado como Super Urgente.';
      }

      let riskLevel: 'critical' | 'high' | 'medium' | 'low' = 'low';
      if (overtimeProbability >= 85) riskLevel = 'critical';
      else if (overtimeProbability >= 70) riskLevel = 'high';
      else if (overtimeProbability >= 40) riskLevel = 'medium';

      forecasts.push({
        date: dateStr,
        dayOfWeek: getDayOfWeekName(dateStr),
        isWeekend: isSun || isSat,
        totalOrders,
        totalPieces,
        dayOrders,
        estimatedHours,
        regularAvailableHours,
        estimatedOvertimeHours,
        overtimeProbability,
        riskLevel,
        bottleneckSectorKey,
        bottleneckSectorName,
        bottleneckPercentage: maxSectorPercentage,
        overloadReason,
        suggestedAction,
      });
    }

    return forecasts;
  }, [selectedMonth, occupancy60Days, orders, activeEmployeesCount]);

  // Estatísticas consolidadas do mês
  const monthlyStats = useMemo(() => {
    const totalOrdersCount = monthOrders.length;
    const totalPieces = monthOrders.reduce((acc, o) => acc + o.quantityPieces, 0);
    const totalRevenue = monthOrders.reduce((acc, o) => acc + (o.totalValue || 0), 0);
    const avgTicket = totalOrdersCount > 0 ? Math.round(totalRevenue / totalOrdersCount) : 0;
    const avgPiecePrice = totalPieces > 0 ? Math.round((totalRevenue / totalPieces) * 10) / 10 : 0;

    const completedOrders = monthOrders.filter((o) => o.status === OrderStatus.CONCLUIDO).length;
    const inProductionOrders = monthOrders.filter(
      (o) => o.status !== OrderStatus.CONCLUIDO && o.status !== OrderStatus.AGUARDANDO
    ).length;

    // Horas totais do mês
    const totalHoursDemand = monthDailyForecasts.reduce((sum, d) => sum + d.estimatedHours, 0);
    const totalOvertimeHours = monthDailyForecasts.reduce((sum, d) => sum + d.estimatedOvertimeHours, 0);

    // Dias críticos com probabilidade alta ou crítica de horas extras
    const criticalOvertimeDays = monthDailyForecasts.filter((d) => d.overtimeProbability >= 70);
    const highRiskDaysCount = criticalOvertimeDays.length;

    // Dias úteis trabalhados no mês
    const workingDaysWithOrders = monthDailyForecasts.filter((d) => !d.isWeekend && d.totalPieces > 0);
    const avgOccupancy =
      workingDaysWithOrders.length > 0
        ? Math.round(
            workingDaysWithOrders.reduce((sum, d) => sum + d.bottleneckPercentage, 0) /
              workingDaysWithOrders.length
          )
        : 0;

    return {
      totalOrdersCount,
      totalPieces,
      totalRevenue,
      avgTicket,
      avgPiecePrice,
      completedOrders,
      inProductionOrders,
      totalHoursDemand: Math.round(totalHoursDemand * 10) / 10,
      totalOvertimeHours: Math.round(totalOvertimeHours * 10) / 10,
      highRiskDaysCount,
      criticalOvertimeDays,
      avgOccupancy,
    };
  }, [monthOrders, monthDailyForecasts]);

  // Dias com maior probabilidade de horas extras (Top críticos)
  const topOvertimeDays = useMemo(() => {
    return [...monthDailyForecasts]
      .filter((d) => d.totalPieces > 0)
      .sort((a, b) => b.overtimeProbability - a.overtimeProbability)
      .slice(0, 6);
  }, [monthDailyForecasts]);

  // Distribuição por Técnica de Estamparia
  const techniqueStats = useMemo(() => {
    const stats: Record<string, { count: number; pieces: number; revenue: number; percentage: number }> = {};

    Object.values(PrintTechnique).forEach((tech) => {
      stats[tech] = { count: 0, pieces: 0, revenue: 0, percentage: 0 };
    });

    monthOrders.forEach((o) => {
      const tech = o.technique || PrintTechnique.SUBLIMACAO_TOTAL;
      if (!stats[tech]) {
        stats[tech] = { count: 0, pieces: 0, revenue: 0, percentage: 0 };
      }
      stats[tech].count += 1;
      stats[tech].pieces += o.quantityPieces;
      stats[tech].revenue += o.totalValue || 0;
    });

    const totalPieces = monthlyStats.totalPieces || 1;
    Object.keys(stats).forEach((tech) => {
      stats[tech].percentage = Math.round((stats[tech].pieces / totalPieces) * 100);
    });

    return Object.entries(stats)
      .map(([tech, data]) => ({ technique: tech as PrintTechnique, ...data }))
      .sort((a, b) => b.pieces - a.pieces);
  }, [monthOrders, monthlyStats.totalPieces]);

  // Distribuição por Modelo de Camisa
  const itemTypeStats = useMemo(() => {
    const stats: Record<string, { count: number; pieces: number; revenue: number }> = {};

    monthOrders.forEach((o) => {
      const type = o.type || ItemType.CAMISA_BASICA;
      if (!stats[type]) stats[type] = { count: 0, pieces: 0, revenue: 0 };
      stats[type].count += 1;
      stats[type].pieces += o.quantityPieces;
      stats[type].revenue += o.totalValue || 0;
    });

    return Object.entries(stats)
      .map(([type, data]) => ({ type, ...data }))
      .sort((a, b) => b.pieces - a.pieces);
  }, [monthOrders]);

  // Distribuição por Tecido
  const fabricStats = useMemo(() => {
    const stats: Record<string, { count: number; pieces: number }> = {};

    monthOrders.forEach((o) => {
      const fab = o.fabric || FabricType.DRY_FIT;
      if (!stats[fab]) stats[fab] = { count: 0, pieces: 0 };
      stats[fab].count += 1;
      stats[fab].pieces += o.quantityPieces;
    });

    return Object.entries(stats)
      .map(([fabric, data]) => ({ fabric, ...data }))
      .sort((a, b) => b.pieces - a.pieces);
  }, [monthOrders]);

  // Filtro de pedidos da tabela de serviços do mês
  const filteredOrders = useMemo(() => {
    return monthOrders.filter((order) => {
      // Busca
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        const matchesClient = order.client.toLowerCase().includes(q);
        const matchesNum = order.orderNumber.toLowerCase().includes(q);
        const matchesSeller = order.seller?.toLowerCase().includes(q);
        if (!matchesClient && !matchesNum && !matchesSeller) return false;
      }

      // Técnica
      if (techniqueFilter !== 'ALL' && order.technique !== techniqueFilter) {
        return false;
      }

      // Status
      if (statusFilter !== 'ALL' && order.status !== statusFilter) {
        return false;
      }

      // Risco de Hora Extra
      if (riskFilter === 'CRITICAL') {
        const dayForecast = monthDailyForecasts.find((d) => d.date === order.scheduledDate);
        if (!dayForecast || dayForecast.overtimeProbability < 85) return false;
      } else if (riskFilter === 'OVERTIME') {
        const dayForecast = monthDailyForecasts.find((d) => d.date === order.scheduledDate);
        if (!dayForecast || dayForecast.overtimeProbability < 70) return false;
      }

      return true;
    });
  }, [monthOrders, searchQuery, techniqueFilter, statusFilter, riskFilter, monthDailyForecasts]);

  // Exportar dados em CSV
  const handleExportCsv = () => {
    const headers = [
      'Pedido',
      'Cliente',
      'Contato',
      'Vendedor',
      'Modelo',
      'Tecido',
      'Tecnica',
      'Pecas',
      'Preco_Unitario_RS',
      'Total_RS',
      'Data_Agendada',
      'Prazo_Final',
      'Prioridade',
      'Status',
    ];

    const rows = monthOrders.map((o) => [
      `"${o.orderNumber}"`,
      `"${o.client.replace(/"/g, '""')}"`,
      `"${o.phone || ''}"`,
      `"${o.seller || ''}"`,
      `"${o.type}"`,
      `"${o.fabric}"`,
      `"${o.technique}"`,
      o.quantityPieces,
      (o.unitPrice || 0).toFixed(2),
      (o.totalValue || 0).toFixed(2),
      o.scheduledDate,
      o.promisedDeadline,
      `"${o.priority}"`,
      `"${o.status}"`,
    ]);

    const csvContent = [headers.join(';'), ...rows.map((r) => r.join(';'))].join('\n');
    const blob = new Blob(['\uFEFF' + csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `relatorio-planinp-dk-${selectedMonth}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  // Imprimir relatório
  const handlePrint = () => {
    window.print();
  };

  return (
    <div className="space-y-6 pb-12">
      {/* Barra de Controle de Relatório & Seletor de Mês */}
      <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-black text-[#5DFF3F] flex items-center justify-center font-bold shadow-sm">
            <FileBarChart2 className="w-5 h-5" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h2 className="text-xl font-extrabold text-slate-900">Relatório Mensal de Produção • PLANINP - DK</h2>
              <span className="px-2 py-0.5 rounded-full text-xs font-bold bg-[#5DFF3F]/20 text-black border border-[#5DFF3F]/40">
                Estamparia DK
              </span>
            </div>
            <p className="text-xs text-slate-500">
              PLANejamento INteligente de Produção: Análise de serviços, faturamento, gargalos e previsão de horas extras
            </p>
          </div>
        </div>

        {/* Seletor de Mês & Ações de Exportação */}
        <div className="flex flex-wrap items-center gap-2.5">
          <div className="flex items-center bg-slate-100 p-1 rounded-xl border border-slate-200">
            <button
              onClick={handlePrevMonth}
              className="p-1.5 hover:bg-white text-slate-700 hover:text-black rounded-lg transition-colors cursor-pointer"
              title="Mês anterior"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <div className="px-3 py-1 flex items-center gap-1.5 font-bold text-sm text-slate-900 min-w-[140px] justify-center">
              <Calendar className="w-4 h-4 text-[#5DFF3F] fill-black" />
              <span>{selectedMonthDisplay}</span>
            </div>
            <button
              onClick={handleNextMonth}
              className="p-1.5 hover:bg-white text-slate-700 hover:text-black rounded-lg transition-colors cursor-pointer"
              title="Próximo mês"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>

          <button
            onClick={handleExportCsv}
            className="flex items-center gap-2 px-3.5 py-2 text-xs font-bold rounded-xl border border-slate-200 bg-white text-slate-700 hover:bg-slate-50 hover:text-black transition-colors cursor-pointer shadow-xs"
            title="Exportar dados para planilha CSV"
          >
            <Download className="w-3.5 h-3.5 text-slate-500" />
            <span>Exportar CSV</span>
          </button>

          <button
            onClick={handlePrint}
            className="flex items-center gap-2 px-3.5 py-2 text-xs font-bold rounded-xl bg-black text-white hover:bg-neutral-800 transition-colors cursor-pointer shadow-xs"
            title="Imprimir relatório executivo formatado"
          >
            <Printer className="w-3.5 h-3.5 text-[#5DFF3F]" />
            <span>Imprimir</span>
          </button>
        </div>
      </div>

      {/* Navegação Secundária por Abas do Relatório */}
      <div className="flex items-center gap-2 border-b border-slate-200 pb-2 overflow-x-auto text-sm">
        <button
          onClick={() => setActiveTabSub('geral')}
          className={`flex items-center gap-2 px-4 py-2 rounded-xl font-bold transition-all cursor-pointer whitespace-nowrap ${
            activeTabSub === 'geral'
              ? 'bg-black text-[#5DFF3F] shadow-sm'
              : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
          }`}
        >
          <Activity className="w-4 h-4" />
          <span>Visão Geral do Mês</span>
        </button>

        <button
          onClick={() => setActiveTabSub('horas_extras')}
          className={`flex items-center gap-2 px-4 py-2 rounded-xl font-bold transition-all cursor-pointer whitespace-nowrap ${
            activeTabSub === 'horas_extras'
              ? 'bg-black text-[#5DFF3F] shadow-sm'
              : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
          }`}
        >
          <Clock className="w-4 h-4" />
          <span>Previsão de Horas Extras & Dias Críticos</span>
          {monthlyStats.highRiskDaysCount > 0 && (
            <span className="px-1.5 py-0.2 rounded-full text-[10px] font-black bg-red-500 text-white">
              {monthlyStats.highRiskDaysCount}
            </span>
          )}
        </button>

        <button
          onClick={() => setActiveTabSub('servicos')}
          className={`flex items-center gap-2 px-4 py-2 rounded-xl font-bold transition-all cursor-pointer whitespace-nowrap ${
            activeTabSub === 'servicos'
              ? 'bg-black text-[#5DFF3F] shadow-sm'
              : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
          }`}
        >
          <BarChart3 className="w-4 h-4" />
          <span>Ordens de Serviço ({monthOrders.length})</span>
        </button>

        <button
          onClick={() => setActiveTabSub('tecnicas')}
          className={`flex items-center gap-2 px-4 py-2 rounded-xl font-bold transition-all cursor-pointer whitespace-nowrap ${
            activeTabSub === 'tecnicas'
              ? 'bg-black text-[#5DFF3F] shadow-sm'
              : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
          }`}
        >
          <Layers className="w-4 h-4" />
          <span>Distribuição por Técnica & Tecido</span>
        </button>
      </div>

      {/* Banner de Resumo Rápido Executivo com Alertas de Sobrecarga */}
      {monthlyStats.highRiskDaysCount > 0 && (
        <div className="bg-amber-50 border-2 border-amber-300 p-4 rounded-2xl flex flex-col md:flex-row md:items-center justify-between gap-4 text-amber-950">
          <div className="flex items-start gap-3">
            <div className="p-2 bg-amber-500 text-white rounded-xl shadow-xs shrink-0 mt-0.5">
              <ShieldAlert className="w-5 h-5" />
            </div>
            <div>
              <h3 className="font-extrabold text-sm text-amber-900 flex items-center gap-2">
                Atenção Gerencial: {monthlyStats.highRiskDaysCount} dia(s) com alta probabilidade de Horas Extras em{' '}
                {selectedMonthDisplay}
              </h3>
              <p className="text-xs text-amber-800 mt-0.5 leading-relaxed">
                Estão previstas aproximadamente <strong>{monthlyStats.totalOvertimeHours}h extras</strong> no mês para
                suportar picos de carga, especialmente nos setores de <strong>Costura</strong> e <strong>Sublimação</strong>.
                Recomenda-se escalonar a produção ou antecipar o corte das tiragens maiores.
              </p>
            </div>
          </div>
          <button
            onClick={() => setActiveTabSub('horas_extras')}
            className="shrink-0 px-4 py-2 bg-amber-900 text-amber-50 hover:bg-black rounded-xl text-xs font-bold transition-colors cursor-pointer"
          >
            Ver Dias Críticos
          </button>
        </div>
      )}

      {/* Grid de KPIs do Mês */}
      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-3.5">
        {/* 1. Total Pedidos */}
        <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-xs">
          <div className="flex items-center justify-between text-slate-500 mb-1.5">
            <span className="text-xs font-semibold">Total de Pedidos</span>
            <FileBarChart2 className="w-4 h-4 text-black" />
          </div>
          <div className="text-2xl font-black text-slate-900">{monthlyStats.totalOrdersCount}</div>
          <div className="text-[11px] text-slate-500 mt-1 flex items-center justify-between">
            <span>{monthlyStats.completedOrders} concluídos</span>
            <span>{monthlyStats.inProductionOrders} em fábrica</span>
          </div>
        </div>

        {/* 2. Total Peças */}
        <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-xs">
          <div className="flex items-center justify-between text-slate-500 mb-1.5">
            <span className="text-xs font-semibold">Peças no Mês</span>
            <Scissors className="w-4 h-4 text-black" />
          </div>
          <div className="text-2xl font-black text-slate-900">{monthlyStats.totalPieces.toLocaleString('pt-BR')}</div>
          <div className="text-[11px] text-slate-500 mt-1">
            Média: {monthlyStats.totalOrdersCount > 0 ? Math.round(monthlyStats.totalPieces / monthlyStats.totalOrdersCount) : 0} peças/pedido
          </div>
        </div>

        {/* 3. Faturamento Previsto */}
        <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-xs">
          <div className="flex items-center justify-between text-slate-500 mb-1.5">
            <span className="text-xs font-semibold">Faturamento Mês</span>
            <DollarSign className="w-4 h-4 text-emerald-600" />
          </div>
          <div className="text-2xl font-black text-emerald-700">
            {monthlyStats.totalRevenue.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })}
          </div>
          <div className="text-[11px] text-slate-500 mt-1">
            R$ {monthlyStats.avgPiecePrice.toFixed(2)} / peça
          </div>
        </div>

        {/* 4. Carga de Horas */}
        <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-xs">
          <div className="flex items-center justify-between text-slate-500 mb-1.5">
            <span className="text-xs font-semibold">Carga de Horas</span>
            <Clock className="w-4 h-4 text-blue-600" />
          </div>
          <div className="text-2xl font-black text-slate-900">{monthlyStats.totalHoursDemand}h</div>
          <div className="text-[11px] text-slate-500 mt-1">Equipe ativa: {activeEmployeesCount} pessoas</div>
        </div>

        {/* 5. Previsão de Horas Extras */}
        <div className={`p-4 rounded-2xl border shadow-xs ${
          monthlyStats.totalOvertimeHours > 0 ? 'bg-red-50/70 border-red-200' : 'bg-white border-slate-200'
        }`}>
          <div className="flex items-center justify-between text-slate-500 mb-1.5">
            <span className="text-xs font-semibold">Horas Extras Previstas</span>
            <Zap className={`w-4 h-4 ${monthlyStats.totalOvertimeHours > 0 ? 'text-red-600' : 'text-slate-400'}`} />
          </div>
          <div className={`text-2xl font-black ${monthlyStats.totalOvertimeHours > 0 ? 'text-red-700' : 'text-slate-900'}`}>
            +{monthlyStats.totalOvertimeHours}h
          </div>
          <div className="text-[11px] text-slate-600 mt-1 font-medium">
            {monthlyStats.highRiskDaysCount} dias em alerta crítico
          </div>
        </div>

        {/* 6. Taxa Média de Ocupação */}
        <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-xs">
          <div className="flex items-center justify-between text-slate-500 mb-1.5">
            <span className="text-xs font-semibold">Ocupação Média</span>
            <TrendingUp className="w-4 h-4 text-black" />
          </div>
          <div className="text-2xl font-black text-slate-900">{monthlyStats.avgOccupancy}%</div>
          <div className="w-full bg-slate-100 rounded-full h-1.5 mt-2 overflow-hidden">
            <div
              className={`h-full rounded-full ${
                monthlyStats.avgOccupancy > 90 ? 'bg-red-500' : monthlyStats.avgOccupancy > 75 ? 'bg-amber-500' : 'bg-[#5DFF3F]'
              }`}
              style={{ width: `${Math.min(100, monthlyStats.avgOccupancy)}%` }}
            />
          </div>
        </div>
      </div>

      {/* CONTEÚDO DA ABA 1: VISÃO GERAL DO MÊS */}
      {activeTabSub === 'geral' && (
        <div className="space-y-6">
          {/* Seção 1: Top Dias com Maior Probabilidade de Horas Extras */}
          <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-xs">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-4">
              <div>
                <h3 className="text-base font-extrabold text-slate-900 flex items-center gap-2">
                  <Clock className="w-5 h-5 text-red-600" />
                  <span>Dias com Maior Probabilidade de Horas Extras em {selectedMonthDisplay}</span>
                </h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  Calculado cruzando o volume de peças agendadas, horas de operação demandadas e limites da jornada
                </p>
              </div>
              <button
                onClick={() => setActiveTabSub('horas_extras')}
                className="text-xs font-bold text-black hover:text-neutral-700 flex items-center gap-1 cursor-pointer"
              >
                Ver grade diária completa <ArrowUpRight className="w-3.5 h-3.5" />
              </button>
            </div>

            {topOvertimeDays.length === 0 ? (
              <div className="p-8 text-center bg-slate-50 rounded-xl border border-dashed border-slate-200 text-slate-500 text-sm">
                Nenhum serviço ou pedido agendado para o mês de {selectedMonthDisplay}.
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {topOvertimeDays.map((day) => {
                  const isCritical = day.overtimeProbability >= 85;
                  const isHigh = day.overtimeProbability >= 70 && day.overtimeProbability < 85;

                  return (
                    <div
                      key={day.date}
                      className={`p-4 rounded-xl border-2 transition-all flex flex-col justify-between ${
                        isCritical
                          ? 'border-red-300 bg-red-50/40'
                          : isHigh
                          ? 'border-amber-300 bg-amber-50/40'
                          : 'border-slate-200 bg-slate-50/50'
                      }`}
                    >
                      <div>
                        <div className="flex items-center justify-between mb-2">
                          <div className="flex items-center gap-2">
                            <span className="font-extrabold text-base text-slate-900">
                              {formatShortDate(day.date)}
                            </span>
                            <span className="text-xs font-medium text-slate-500">
                              ({day.dayOfWeek})
                            </span>
                          </div>

                          <div
                            className={`px-2.5 py-0.5 rounded-full text-xs font-black uppercase tracking-wider flex items-center gap-1 ${
                              isCritical
                                ? 'bg-red-600 text-white shadow-xs'
                                : isHigh
                                ? 'bg-amber-500 text-white shadow-xs'
                                : 'bg-emerald-100 text-emerald-800'
                            }`}
                          >
                            <Zap className="w-3 h-3" />
                            <span>{day.overtimeProbability}% Probabilidade</span>
                          </div>
                        </div>

                        <div className="grid grid-cols-2 gap-2 my-2 text-xs">
                          <div className="p-2 bg-white rounded-lg border border-slate-200">
                            <span className="text-slate-500 block text-[10px]">Carga Agendada</span>
                            <span className="font-bold text-slate-900">{day.totalPieces} peças ({day.totalOrders} pedidos)</span>
                          </div>

                          <div className="p-2 bg-white rounded-lg border border-slate-200">
                            <span className="text-slate-500 block text-[10px]">Tempo Estimado</span>
                            <span className="font-bold text-slate-900">{day.estimatedHours}h ({day.estimatedOvertimeHours > 0 ? `+${day.estimatedOvertimeHours}h extra` : 'Normal'})</span>
                          </div>
                        </div>

                        <div className="text-xs text-slate-700 bg-white/80 p-2.5 rounded-lg border border-slate-200 mt-2 space-y-1">
                          <div className="font-bold text-slate-900 flex items-center gap-1">
                            <AlertTriangle className={`w-3.5 h-3.5 ${isCritical ? 'text-red-500' : 'text-amber-500'}`} />
                            <span>Gargalo: {day.bottleneckSectorName || 'Geral'} ({day.bottleneckPercentage}%)</span>
                          </div>
                          <p className="text-[11px] text-slate-600 leading-snug">{day.suggestedAction}</p>
                        </div>
                      </div>

                      <div className="mt-3 pt-2.5 border-t border-slate-200/60 flex items-center justify-between text-[11px] text-slate-500">
                        <span>Clientes: {day.dayOrders.map((o) => o.client).slice(0, 2).join(', ')}{day.dayOrders.length > 2 ? '...' : ''}</span>
                        {onNavigateToCalendar && (
                          <button
                            onClick={() => onNavigateToCalendar(day.date)}
                            className="text-black hover:underline font-bold flex items-center gap-0.5 cursor-pointer"
                          >
                            Ver dia <ChevronRight className="w-3 h-3" />
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* Gráficos Rápidos de Composição do Mês */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Técnicas de Estamparia */}
            <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-xs">
              <h3 className="text-base font-extrabold text-slate-900 flex items-center gap-2 mb-1">
                <Layers className="w-5 h-5 text-black" />
                <span>Técnicas de Estamparia no Mês</span>
              </h3>
              <p className="text-xs text-slate-500 mb-4">Participação de cada processo produtivo no volume total</p>

              <div className="space-y-3.5">
                {techniqueStats.map((item) => (
                  <div key={item.technique} className="space-y-1">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-bold text-slate-900">{item.technique}</span>
                      <span className="font-medium text-slate-600">
                        {item.pieces} peças ({item.percentage}%) • {item.count} pedidos
                      </span>
                    </div>
                    <div className="w-full bg-slate-100 rounded-full h-2.5 overflow-hidden">
                      <div
                        className="bg-black h-full rounded-full transition-all duration-300"
                        style={{ width: `${item.percentage}%` }}
                      />
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Modelos de Camisas & Peças */}
            <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-xs">
              <h3 className="text-base font-extrabold text-slate-900 flex items-center gap-2 mb-1">
                <Scissors className="w-5 h-5 text-black" />
                <span>Modelos de Peças Mais Produzidos</span>
              </h3>
              <p className="text-xs text-slate-500 mb-4">Volume de corte e montagem por modelagem</p>

              <div className="space-y-3">
                {itemTypeStats.slice(0, 5).map((item, idx) => {
                  const totalP = monthlyStats.totalPieces || 1;
                  const pct = Math.round((item.pieces / totalP) * 100);

                  return (
                    <div key={item.type} className="flex items-center justify-between p-2.5 rounded-xl bg-slate-50 border border-slate-100">
                      <div className="flex items-center gap-3">
                        <span className="w-6 h-6 rounded-lg bg-black text-[#5DFF3F] text-xs font-black flex items-center justify-center">
                          {idx + 1}
                        </span>
                        <div>
                          <span className="text-xs font-bold text-slate-900 block">{item.type}</span>
                          <span className="text-[11px] text-slate-500">{item.count} pedidos • {pct}% da fábrica</span>
                        </div>
                      </div>
                      <div className="text-right">
                        <span className="text-xs font-extrabold text-slate-900 block">{item.pieces} peças</span>
                        <span className="text-[10px] text-emerald-700 font-bold">
                          {item.revenue.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })}
                        </span>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* CONTEÚDO DA ABA 2: PREVISÃO DE HORAS EXTRAS & DIAS CRÍTICOS */}
      {activeTabSub === 'horas_extras' && (
        <div className="space-y-6">
          <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-xs">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-6">
              <div>
                <h3 className="text-lg font-extrabold text-slate-900 flex items-center gap-2">
                  <Clock className="w-5 h-5 text-red-600" />
                  <span>Diagnóstico Preditivo de Horas Extras por Dia ({selectedMonthDisplay})</span>
                </h3>
                <p className="text-xs text-slate-500 mt-1">
                  Mapeamento dia a dia para o encarregado e a diretoria saberem antecipadamente onde haverá estouro de jornada
                </p>
              </div>

              <div className="flex items-center gap-2 text-xs">
                <span className="flex items-center gap-1 font-bold text-slate-700">
                  <span className="w-3 h-3 rounded-full bg-red-600 inline-block" /> Crítico (85-100%)
                </span>
                <span className="flex items-center gap-1 font-bold text-slate-700 ml-2">
                  <span className="w-3 h-3 rounded-full bg-amber-500 inline-block" /> Alto (70-84%)
                </span>
                <span className="flex items-center gap-1 font-bold text-slate-700 ml-2">
                  <span className="w-3 h-3 rounded-full bg-slate-300 inline-block" /> Normal
                </span>
              </div>
            </div>

            {/* Tabela de Previsão Diária do Mês */}
            <div className="overflow-x-auto rounded-xl border border-slate-200">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="bg-slate-100 text-slate-700 font-bold border-b border-slate-200">
                    <th className="p-3">Data & Dia</th>
                    <th className="p-3">Pedidos / Peças</th>
                    <th className="p-3">Horas Demandadas</th>
                    <th className="p-3">Capacidade Regular</th>
                    <th className="p-3">Horas Extras Previstas</th>
                    <th className="p-3">Gargalo Setorial</th>
                    <th className="p-3">Probabilidade de HE</th>
                    <th className="p-3">Recomendação Operacional</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200">
                  {monthDailyForecasts.map((day) => {
                    const isCritical = day.overtimeProbability >= 85;
                    const isHigh = day.overtimeProbability >= 70 && day.overtimeProbability < 85;
                    const hasOrders = day.totalPieces > 0;

                    return (
                      <tr
                        key={day.date}
                        className={`transition-colors ${
                          day.isWeekend
                            ? 'bg-slate-50/60 text-slate-400'
                            : isCritical
                            ? 'bg-red-50/50 hover:bg-red-50'
                            : isHigh
                            ? 'bg-amber-50/40 hover:bg-amber-50'
                            : 'hover:bg-slate-50'
                        }`}
                      >
                        <td className="p-3 font-bold text-slate-900 whitespace-nowrap">
                          {formatShortDate(day.date)} <span className="font-normal text-slate-500">({day.dayOfWeek})</span>
                        </td>

                        <td className="p-3 whitespace-nowrap">
                          {hasOrders ? (
                            <span className="font-semibold text-slate-900">
                              {day.totalPieces} peças <span className="text-slate-500 font-normal">({day.totalOrders} ped)</span>
                            </span>
                          ) : (
                            <span className="text-slate-400">-</span>
                          )}
                        </td>

                        <td className="p-3 font-semibold text-slate-800 whitespace-nowrap">
                          {hasOrders ? `${day.estimatedHours}h` : '-'}
                        </td>

                        <td className="p-3 text-slate-600 whitespace-nowrap">
                          {day.regularAvailableHours > 0 ? `${day.regularAvailableHours}h` : 'Fechada'}
                        </td>

                        <td className="p-3 whitespace-nowrap font-bold">
                          {day.estimatedOvertimeHours > 0 ? (
                            <span className="text-red-700 bg-red-100 px-2 py-0.5 rounded-md">
                              +{day.estimatedOvertimeHours}h extra
                            </span>
                          ) : hasOrders ? (
                            <span className="text-emerald-700 font-normal">0h (No prazo)</span>
                          ) : (
                            <span className="text-slate-400">-</span>
                          )}
                        </td>

                        <td className="p-3 whitespace-nowrap">
                          {day.bottleneckSectorName ? (
                            <span className={`font-medium ${day.bottleneckPercentage > 100 ? 'text-red-700 font-bold' : 'text-slate-700'}`}>
                              {day.bottleneckSectorName} ({day.bottleneckPercentage}%)
                            </span>
                          ) : (
                            <span className="text-slate-400">-</span>
                          )}
                        </td>

                        <td className="p-3 whitespace-nowrap">
                          <div className="flex items-center gap-2">
                            <span
                              className={`px-2 py-0.5 rounded-full text-[11px] font-black ${
                                isCritical
                                  ? 'bg-red-600 text-white'
                                  : isHigh
                                  ? 'bg-amber-500 text-white'
                                  : hasOrders
                                  ? 'bg-slate-200 text-slate-800'
                                  : 'bg-slate-100 text-slate-400'
                              }`}
                            >
                              {day.overtimeProbability}%
                            </span>
                            {hasOrders && (
                              <div className="w-16 bg-slate-200 rounded-full h-1.5 overflow-hidden">
                                <div
                                  className={`h-full ${
                                    isCritical ? 'bg-red-600' : isHigh ? 'bg-amber-500' : 'bg-[#5DFF3F]'
                                  }`}
                                  style={{ width: `${day.overtimeProbability}%` }}
                                />
                              </div>
                            )}
                          </div>
                        </td>

                        <td className="p-3 text-[11px] text-slate-600 max-w-xs">
                          {hasOrders ? day.suggestedAction : <span className="text-slate-400">Sem agendamentos</span>}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* CONTEÚDO DA ABA 3: ORDENS DE SERVIÇO DETALHADAS DO MÊS */}
      {activeTabSub === 'servicos' && (
        <div className="space-y-4">
          {/* Barra de Filtros */}
          <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-xs flex flex-col md:flex-row md:items-center justify-between gap-3">
            <div className="relative flex-1">
              <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Buscar por cliente, nº do pedido ou vendedor..."
                className="w-full pl-10 pr-4 py-2 text-xs bg-slate-50 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-black"
              />
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <select
                value={techniqueFilter}
                onChange={(e) => setTechniqueFilter(e.target.value)}
                className="px-3 py-2 text-xs bg-slate-50 rounded-xl border border-slate-200 text-slate-700 font-semibold focus:outline-none"
              >
                <option value="ALL">Todas as Técnicas</option>
                {Object.values(PrintTechnique).map((tech) => (
                  <option key={tech} value={tech}>
                    {tech}
                  </option>
                ))}
              </select>

              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
                className="px-3 py-2 text-xs bg-slate-50 rounded-xl border border-slate-200 text-slate-700 font-semibold focus:outline-none"
              >
                <option value="ALL">Todos os Status</option>
                {Object.values(OrderStatus).map((st) => (
                  <option key={st} value={st}>
                    {st}
                  </option>
                ))}
              </select>

              <select
                value={riskFilter}
                onChange={(e) => setRiskFilter(e.target.value as any)}
                className="px-3 py-2 text-xs bg-slate-50 rounded-xl border border-slate-200 text-slate-700 font-semibold focus:outline-none"
              >
                <option value="ALL">Todos os Riscos</option>
                <option value="OVERTIME">Risco de Hora Extra (≥70%)</option>
                <option value="CRITICAL">Apenas Crítico (≥85%)</option>
              </select>
            </div>
          </div>

          {/* Tabela de Serviços */}
          <div className="bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="bg-slate-100 text-slate-700 font-bold border-b border-slate-200">
                    <th className="p-3">Nº Pedido</th>
                    <th className="p-3">Cliente & Contato</th>
                    <th className="p-3">Modelo & Tecido</th>
                    <th className="p-3">Técnica de Estampa</th>
                    <th className="p-3 text-right">Qtd Peças</th>
                    <th className="p-3 text-right">Valor Total</th>
                    <th className="p-3">Data Agendada</th>
                    <th className="p-3">Prazo Limite</th>
                    <th className="p-3">Status</th>
                    <th className="p-3 text-center">Ações</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200">
                  {filteredOrders.length === 0 ? (
                    <tr>
                      <td colSpan={10} className="p-8 text-center text-slate-500">
                        Nenhum pedido encontrado com os filtros selecionados para {selectedMonthDisplay}.
                      </td>
                    </tr>
                  ) : (
                    filteredOrders.map((order) => {
                      const dayForecast = monthDailyForecasts.find((d) => d.date === order.scheduledDate);
                      const isHighOvertime = dayForecast && dayForecast.overtimeProbability >= 70;

                      return (
                        <tr key={order.id} className="hover:bg-slate-50/80 transition-colors">
                          <td className="p-3 font-bold text-slate-900 whitespace-nowrap">
                            <span className="font-mono bg-slate-100 px-2 py-0.5 rounded border border-slate-200">
                              {order.orderNumber}
                            </span>
                          </td>

                          <td className="p-3">
                            <span className="font-bold text-slate-900 block">{order.client}</span>
                            <span className="text-[11px] text-slate-500">{order.phone || 'Sem fone'}</span>
                          </td>

                          <td className="p-3">
                            <span className="font-semibold text-slate-900 block">{order.type}</span>
                            <span className="text-[11px] text-slate-500">{order.fabric}</span>
                          </td>

                          <td className="p-3">
                            <span className="inline-block px-2 py-0.5 rounded-md bg-neutral-100 font-semibold text-neutral-800 text-[11px] border border-neutral-200">
                              {order.technique}
                            </span>
                          </td>

                          <td className="p-3 text-right font-bold text-slate-900 whitespace-nowrap">
                            {order.quantityPieces} un
                          </td>

                          <td className="p-3 text-right font-extrabold text-emerald-700 whitespace-nowrap">
                            {(order.totalValue || 0).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })}
                          </td>

                          <td className="p-3 whitespace-nowrap">
                            <div className="font-semibold text-slate-900">{formatBrazilianDate(order.scheduledDate)}</div>
                            {isHighOvertime && (
                              <span className="inline-flex items-center gap-0.5 text-[10px] font-bold text-red-600">
                                <Zap className="w-2.5 h-2.5" /> Risco HE
                              </span>
                            )}
                          </td>

                          <td className="p-3 whitespace-nowrap text-slate-700">
                            {formatBrazilianDate(order.promisedDeadline)}
                          </td>

                          <td className="p-3 whitespace-nowrap">
                            <span
                              className={`px-2 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider ${
                                order.status === OrderStatus.CONCLUIDO
                                  ? 'bg-emerald-100 text-emerald-800'
                                  : order.status === OrderStatus.PRODUCAO || order.status === OrderStatus.COSTURA
                                  ? 'bg-blue-100 text-blue-800'
                                  : order.status === OrderStatus.ARTE
                                  ? 'bg-purple-100 text-purple-800'
                                  : 'bg-amber-100 text-amber-800'
                              }`}
                            >
                              {order.status}
                            </span>
                          </td>

                          <td className="p-3 text-center whitespace-nowrap">
                            <button
                              onClick={() => onOpenTimelineModal(order)}
                              className="px-2.5 py-1 text-xs font-bold rounded-lg bg-black text-[#5DFF3F] hover:bg-neutral-800 transition-colors cursor-pointer"
                              title="Acompanhar Etapas de Produção"
                            >
                              Ver Etapas
                            </button>
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>

            <div className="p-3 bg-slate-50 border-t border-slate-200 text-xs text-slate-500 flex items-center justify-between">
              <span>Mostrando {filteredOrders.length} de {monthOrders.length} serviços agendados</span>
              <span className="font-semibold text-slate-700">
                Total Filtrado: {filteredOrders.reduce((s, o) => s + o.quantityPieces, 0)} peças
              </span>
            </div>
          </div>
        </div>
      )}

      {/* CONTEÚDO DA ABA 4: DISTRIBUIÇÃO TÉCNICAS & TECIDOS */}
      {activeTabSub === 'tecnicas' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Técnicas */}
          <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-xs space-y-4">
            <div>
              <h3 className="text-base font-extrabold text-slate-900 flex items-center gap-2">
                <Layers className="w-5 h-5 text-black" />
                <span>Consolidado por Técnica de Estamparia</span>
              </h3>
              <p className="text-xs text-slate-500 mt-0.5">
                Impacto no consumo de maquinários (plotters, telas e prensas térmicas)
              </p>
            </div>

            <div className="space-y-3">
              {techniqueStats.map((item) => (
                <div key={item.technique} className="p-3.5 rounded-xl border border-slate-200 bg-slate-50/60">
                  <div className="flex items-center justify-between mb-1.5">
                    <span className="font-extrabold text-xs text-slate-900">{item.technique}</span>
                    <span className="font-bold text-xs text-emerald-700">
                      {item.revenue.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })}
                    </span>
                  </div>
                  <div className="w-full bg-slate-200 rounded-full h-2 overflow-hidden mb-2">
                    <div className="bg-black h-full rounded-full" style={{ width: `${item.percentage}%` }} />
                  </div>
                  <div className="flex items-center justify-between text-[11px] text-slate-500">
                    <span>{item.pieces} peças produzidas ({item.percentage}% do mês)</span>
                    <span>{item.count} pedidos</span>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Tecidos */}
          <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-xs space-y-4">
            <div>
              <h3 className="text-base font-extrabold text-slate-900 flex items-center gap-2">
                <Scissors className="w-5 h-5 text-black" />
                <span>Consolidado por Tecido & Malharia</span>
              </h3>
              <p className="text-xs text-slate-500 mt-0.5">
                Demanda de matérias-primas e impacto no tempo de enfestamento e costura
              </p>
            </div>

            <div className="space-y-3">
              {fabricStats.map((item) => {
                const totalPieces = monthlyStats.totalPieces || 1;
                const pct = Math.round((item.pieces / totalPieces) * 100);

                return (
                  <div key={item.fabric} className="p-3 rounded-xl border border-slate-200 bg-slate-50/60">
                    <div className="flex items-center justify-between mb-1">
                      <span className="font-bold text-xs text-slate-900">{item.fabric}</span>
                      <span className="font-extrabold text-xs text-slate-900">{item.pieces} peças</span>
                    </div>
                    <div className="w-full bg-slate-200 rounded-full h-1.5 overflow-hidden mb-1.5">
                      <div className="bg-[#5DFF3F] h-full rounded-full" style={{ width: `${pct}%` }} />
                    </div>
                    <div className="flex items-center justify-between text-[11px] text-slate-500">
                      <span>{pct}% do consumo total de tecido</span>
                      <span>{item.count} pedidos</span>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
