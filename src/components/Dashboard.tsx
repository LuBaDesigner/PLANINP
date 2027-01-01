import React from 'react';
import {
  ProductionOrder,
  DayOccupancy,
  SectorCapacity,
  Employee,
  OrderStatus,
} from '../types.ts';
import {
  diffDays,
  formatBrazilianDate,
  formatShortDate,
} from '../utils/dateUtils.ts';
import {
  Activity,
  AlertTriangle,
  CheckCircle2,
  Clock,
  TrendingUp,
  Flame,
  CalendarCheck,
  Package,
  Layers,
  Sparkles,
  ArrowRight,
  ShieldCheck,
  Users,
  FileBarChart2,
} from 'lucide-react';
import planinpLogo from '../assets/images/planinp_dk_logo_1789331992329.jpg';

interface DashboardProps {
  orders: ProductionOrder[];
  occupancy60Days: DayOccupancy[];
  sectors: SectorCapacity[];
  employees: Employee[];
  systemDate: string;
  onNavigateToCalendar: () => void;
  onNavigateToSimulator: () => void;
  onNavigateToOrders: (filterStatus?: string) => void;
  onSelectDayDetails: (day: DayOccupancy) => void;
  onNavigateToReports?: () => void;
}

export const Dashboard: React.FC<DashboardProps> = ({
  orders,
  occupancy60Days,
  sectors,
  employees,
  systemDate,
  onNavigateToCalendar,
  onNavigateToSimulator,
  onNavigateToOrders,
  onSelectDayDetails,
  onNavigateToReports,
}) => {
  // 1. Métricas de Pedidos
  const activeOrders = orders.filter((o) => o.status !== OrderStatus.CONCLUIDO);
  const inProgressOrders = orders.filter(
    (o) => o.status !== OrderStatus.AGUARDANDO && o.status !== OrderStatus.CONCLUIDO
  );
  const completedOrders = orders.filter((o) => o.status === OrderStatus.CONCLUIDO);

  const overdueOrders = activeOrders.filter((o) => {
    const targetDate = o.limitDeadline || o.promisedDeadline;
    return diffDays(systemDate, targetDate) > 0;
  });

  const ordersDueToday = activeOrders.filter((o) => diffDays(o.promisedDeadline, systemDate) === 0);

  const ordersDueNext7Days = activeOrders.filter((o) => {
    const d = diffDays(o.promisedDeadline, systemDate);
    return d >= 0 && d <= 7;
  });

  // 2. Produção (Peças): Dia, Semana (próximos 7 dias), Mês (próximos 30 dias)
  const todayOccupancy = occupancy60Days.find((d) => d.date === systemDate);
  const todayPieces = todayOccupancy ? todayOccupancy.totalPieces : 0;
  const todayOrdersCount = todayOccupancy ? todayOccupancy.totalOrders : 0;

  const next7DaysOccupancy = occupancy60Days.slice(0, 7);
  const weekPieces = next7DaysOccupancy.reduce((acc, d) => acc + d.totalPieces, 0);

  const next30DaysOccupancy = occupancy60Days.slice(0, 30);
  const monthPieces = next30DaysOccupancy.reduce((acc, d) => acc + d.totalPieces, 0);

  // 3. Taxa de ocupação média geral dos 60 dias (excluindo domingos)
  const workDays60 = occupancy60Days.filter((d) => !d.isWeekend || new Date(d.date + 'T00:00:00').getDay() === 6);
  const averageOccupancyPercent =
    workDays60.length > 0
      ? Math.round(workDays60.reduce((acc, d) => acc + d.overallPercentage, 0) / workDays60.length)
      : 0;

  // 4. Rankings: Dias mais carregados e Dias mais livres
  const validWorkDays = occupancy60Days.filter((d) => {
    const isSun = new Date(d.date + 'T00:00:00').getDay() === 0;
    return !isSun;
  });

  const sortedByLoadDesc = [...validWorkDays].sort((a, b) => b.overallPercentage - a.overallPercentage);
  const topLoadedDays = sortedByLoadDesc.slice(0, 5);

  const sortedByLoadAsc = [...validWorkDays].sort((a, b) => a.overallPercentage - b.overallPercentage);
  const topFreeDays = sortedByLoadAsc.slice(0, 5);

  // 5. Tempo médio restante & Tempo médio de produção
  const totalDaysRemaining = activeOrders.reduce((sum, o) => {
    const diff = diffDays(o.promisedDeadline, systemDate);
    return sum + Math.max(0, diff);
  }, 0);
  const avgRemainingDays = activeOrders.length > 0 ? (totalDaysRemaining / activeOrders.length).toFixed(1) : '0';

  // Tempo médio de produção estimado em dias
  const avgProductionCycleDays = '3.5'; // Média típica do ciclo da fábrica DK

  return (
    <div className="space-y-6">
      {/* Banner de Boas-Vindas & Ação Principal */}
      <div className="bg-gradient-to-r from-neutral-900 via-neutral-900 to-black text-white p-6 rounded-2xl border border-neutral-800 shadow-md relative overflow-hidden">
        <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div className="flex items-start gap-4">
            <div className="relative w-14 h-14 sm:w-16 sm:h-16 rounded-2xl overflow-hidden border border-neutral-700 bg-black flex items-center justify-center shadow-md shadow-[#5DFF3F]/20 shrink-0">
              <img
                src={planinpLogo}
                alt="Logo PLANINP - DK"
                className="w-full h-full object-cover"
                referrerPolicy="no-referrer"
              />
            </div>
            <div>
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#5DFF3F]/10 border border-[#5DFF3F]/30 text-[#5DFF3F] text-xs font-bold mb-2">
                <Sparkles className="w-3.5 h-3.5" />
                <span>Estamparia DK • Gestão Fabril Inteligente</span>
              </div>
              <h1 className="text-2xl sm:text-3xl font-black tracking-tight flex items-center gap-2">
                <span>PLANINP</span>
                <span className="text-[#5DFF3F]">- DK</span>
              </h1>
              <p className="text-xs sm:text-sm font-semibold text-neutral-300 mt-0.5">
                <span className="text-[#5DFF3F]">PLAN</span>ejamento{' '}
                <span className="text-[#5DFF3F]">IN</span>teligente de{' '}
                <span className="text-[#5DFF3F]">P</span>rodução
              </p>
              <p className="text-neutral-400 text-xs sm:text-sm mt-1 max-w-2xl leading-relaxed">
                Equilibre a capacidade de corte, serigrafia, sublimação, costura e acabamento. Analise a carga diária dos próximos 60 dias antes de comprometer novos prazos.
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <button
              id="btn-dash-simulador"
              onClick={onNavigateToSimulator}
              className="px-4 py-2.5 rounded-xl bg-[#5DFF3F] hover:bg-[#4de630] text-black font-extrabold text-sm flex items-center gap-2 transition-all shadow-lg shadow-[#5DFF3F]/20 active:scale-95"
            >
              <Sparkles className="w-4 h-4" />
              <span>Simular Encaixe de Pedido</span>
            </button>
            {onNavigateToReports && (
              <button
                id="btn-dash-relatorios"
                onClick={onNavigateToReports}
                className="px-4 py-2.5 rounded-xl bg-neutral-800 hover:bg-neutral-700 text-white font-bold text-sm flex items-center gap-2 border border-neutral-700 transition-all cursor-pointer"
              >
                <FileBarChart2 className="w-4 h-4 text-[#5DFF3F]" />
                <span>Relatórios do Mês</span>
              </button>
            )}
            <button
              id="btn-dash-calendario"
              onClick={onNavigateToCalendar}
              className="px-4 py-2.5 rounded-xl bg-neutral-800 hover:bg-neutral-700 text-white font-bold text-sm flex items-center gap-2 border border-neutral-700 transition-all"
            >
              <CalendarCheck className="w-4 h-4 text-[#5DFF3F]" />
              <span>Abrir Calendário 60D</span>
            </button>
          </div>
        </div>
      </div>

      {/* Grid de Métricas Principais (Cards KPI) */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Card 1: Em Andamento */}
        <div
          onClick={() => onNavigateToOrders('em_andamento')}
          className="bg-white p-5 rounded-2xl border border-slate-200 hover:border-slate-300 shadow-sm transition-all hover:shadow-md cursor-pointer group"
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-slate-500 uppercase tracking-wider">
              Pedidos em Andamento
            </span>
            <div className="w-8 h-8 rounded-lg bg-blue-50 text-blue-600 flex items-center justify-center">
              <Activity className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-3 flex items-baseline gap-2">
            <span className="text-3xl font-black text-slate-900">{inProgressOrders.length}</span>
            <span className="text-xs text-slate-500 font-medium">de {orders.length} pedidos</span>
          </div>
          <div className="mt-2 text-xs text-blue-600 font-semibold flex items-center gap-1 group-hover:translate-x-1 transition-transform">
            <span>Ver na linha do tempo</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </div>
        </div>

        {/* Card 2: Pedidos Atrasados */}
        <div
          onClick={() => onNavigateToOrders('atrasados')}
          className={`p-5 rounded-2xl border shadow-sm transition-all hover:shadow-md cursor-pointer group ${
            overdueOrders.length > 0
              ? 'bg-red-50/70 border-red-200 hover:border-red-300'
              : 'bg-white border-slate-200'
          }`}
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-slate-500 uppercase tracking-wider">
              Pedidos Atrasados
            </span>
            <div
              className={`w-8 h-8 rounded-lg flex items-center justify-center ${
                overdueOrders.length > 0 ? 'bg-red-100 text-red-600' : 'bg-emerald-50 text-emerald-600'
              }`}
            >
              {overdueOrders.length > 0 ? (
                <Flame className="w-4 h-4" />
              ) : (
                <ShieldCheck className="w-4 h-4 text-[#5DFF3F]" />
              )}
            </div>
          </div>
          <div className="mt-3 flex items-baseline gap-2">
            <span
              className={`text-3xl font-black ${
                overdueOrders.length > 0 ? 'text-red-600' : 'text-slate-900'
              }`}
            >
              {overdueOrders.length}
            </span>
            <span className="text-xs text-slate-500 font-medium">
              {overdueOrders.length > 0 ? 'necessitam urgência' : 'nenhum atraso'}
            </span>
          </div>
          <div className="mt-2 text-xs text-red-600 font-semibold flex items-center gap-1 group-hover:translate-x-1 transition-transform">
            <span>{overdueOrders.length > 0 ? 'Visualizar pedidos críticos' : 'Dentro do prazo'}</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </div>
        </div>

        {/* Card 3: Produção do Dia & Semana */}
        <div className="bg-white p-5 rounded-2xl border border-slate-200 hover:border-slate-300 shadow-sm transition-all hover:shadow-md">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-slate-500 uppercase tracking-wider">
              Produção Prevista
            </span>
            <div className="w-8 h-8 rounded-lg bg-emerald-50 text-emerald-600 flex items-center justify-center">
              <Package className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-3 flex items-baseline gap-2">
            <span className="text-3xl font-black text-slate-900">{todayPieces}</span>
            <span className="text-xs text-slate-500 font-medium">peças hoje</span>
          </div>
          <div className="mt-2 text-xs text-slate-500 flex items-center justify-between font-medium">
            <span>Semana: <strong className="text-slate-800">{weekPieces} pcs</strong></span>
            <span>Mês: <strong className="text-slate-800">{monthPieces} pcs</strong></span>
          </div>
        </div>

        {/* Card 4: Taxa de Ocupação Média */}
        <div className="bg-white p-5 rounded-2xl border border-slate-200 hover:border-slate-300 shadow-sm transition-all hover:shadow-md">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-slate-500 uppercase tracking-wider">
              Taxa de Ocupação 60D
            </span>
            <div className="w-8 h-8 rounded-lg bg-neutral-100 text-black flex items-center justify-center font-black text-xs">
              DK
            </div>
          </div>
          <div className="mt-3 flex items-baseline gap-2">
            <span
              className={`text-3xl font-black ${
                averageOccupancyPercent >= 90
                  ? 'text-red-600'
                  : averageOccupancyPercent >= 70
                  ? 'text-amber-600'
                  : 'text-emerald-600'
              }`}
            >
              {averageOccupancyPercent}%
            </span>
            <span className="text-xs text-slate-500 font-medium">média do período</span>
          </div>
          {/* Visual progress bar */}
          <div className="mt-2 w-full bg-slate-100 h-2 rounded-full overflow-hidden">
            <div
              className={`h-full rounded-full transition-all ${
                averageOccupancyPercent >= 90
                  ? 'bg-red-500'
                  : averageOccupancyPercent >= 70
                  ? 'bg-amber-400'
                  : 'bg-[#5DFF3F]'
              }`}
              style={{ width: `${Math.min(100, averageOccupancyPercent)}%` }}
            />
          </div>
        </div>
      </div>

      {/* Linha de Indicadores de Prazos e Tempos */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white p-4 rounded-xl border border-slate-200 flex items-center gap-3.5">
          <div className="w-10 h-10 rounded-lg bg-amber-50 text-amber-600 flex items-center justify-center shrink-0">
            <AlertTriangle className="w-5 h-5" />
          </div>
          <div>
            <p className="text-xs text-slate-500 font-medium">Vencem Hoje</p>
            <p className="text-xl font-extrabold text-slate-900">{ordersDueToday.length} pedido(s)</p>
          </div>
        </div>

        <div className="bg-white p-4 rounded-xl border border-slate-200 flex items-center gap-3.5">
          <div className="w-10 h-10 rounded-lg bg-blue-50 text-blue-600 flex items-center justify-center shrink-0">
            <Clock className="w-5 h-5" />
          </div>
          <div>
            <p className="text-xs text-slate-500 font-medium">Vencem nos Próximos 7 Dias</p>
            <p className="text-xl font-extrabold text-slate-900">{ordersDueNext7Days.length} pedido(s)</p>
          </div>
        </div>

        <div className="bg-white p-4 rounded-xl border border-slate-200 flex items-center gap-3.5">
          <div className="w-10 h-10 rounded-lg bg-purple-50 text-purple-600 flex items-center justify-center shrink-0">
            <TrendingUp className="w-5 h-5" />
          </div>
          <div>
            <p className="text-xs text-slate-500 font-medium">Tempo Médio Restante</p>
            <p className="text-xl font-extrabold text-slate-900">{avgRemainingDays} dias</p>
          </div>
        </div>

        <div className="bg-white p-4 rounded-xl border border-slate-200 flex items-center gap-3.5">
          <div className="w-10 h-10 rounded-lg bg-emerald-50 text-emerald-600 flex items-center justify-center shrink-0">
            <CheckCircle2 className="w-5 h-5" />
          </div>
          <div>
            <p className="text-xs text-slate-500 font-medium">Pedidos Entregues / Concluídos</p>
            <p className="text-xl font-extrabold text-slate-900">{completedOrders.length} pedido(s)</p>
          </div>
        </div>
      </div>

      {/* Grid Duplo: Rankings dos Dias Mais Carregados vs. Mais Livres */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Dias Mais Carregados */}
        <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm">
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-2">
              <div className="w-8 h-8 rounded-lg bg-red-100 text-red-600 flex items-center justify-center">
                <Flame className="w-4 h-4" />
              </div>
              <div>
                <h3 className="font-extrabold text-slate-900 text-sm">Dias Mais Carregados (Gargalos)</h3>
                <p className="text-xs text-slate-500">Dias com maior pressão na linha de produção</p>
              </div>
            </div>
            <button
              onClick={onNavigateToCalendar}
              className="text-xs font-bold text-slate-700 hover:text-black hover:underline"
            >
              Ver todos
            </button>
          </div>

          <div className="space-y-2.5">
            {topLoadedDays.map((day) => (
              <div
                key={day.date}
                onClick={() => onSelectDayDetails(day)}
                className="p-3 rounded-xl bg-slate-50 hover:bg-slate-100 border border-slate-200/80 flex items-center justify-between cursor-pointer transition-colors"
              >
                <div className="flex items-center gap-3">
                  <div className="w-10 text-center">
                    <span className="block text-[10px] font-bold text-slate-400 uppercase">
                      {day.dayOfWeek.slice(0, 3)}
                    </span>
                    <span className="block text-sm font-black text-slate-800">
                      {formatShortDate(day.date)}
                    </span>
                  </div>
                  <div className="border-l border-slate-200 pl-3">
                    <p className="text-xs font-bold text-slate-800">
                      {day.totalPieces} peças <span className="text-slate-400 font-normal">({day.totalOrders} pedidos)</span>
                    </p>
                    <p className="text-[11px] text-slate-500">
                      {day.bottlenecks.length > 0
                        ? `Gargalo: ${day.bottlenecks[0]}`
                        : `Carga horária: ${day.estimatedHours}h`}
                    </p>
                  </div>
                </div>

                <div className="text-right">
                  <span
                    className={`inline-block px-2.5 py-1 rounded-full text-xs font-black ${
                      day.overallPercentage > 100
                        ? 'bg-red-600 text-white'
                        : day.overallPercentage >= 90
                        ? 'bg-red-100 text-red-700'
                        : day.overallPercentage >= 75
                        ? 'bg-amber-100 text-amber-800'
                        : 'bg-emerald-100 text-emerald-800'
                    }`}
                  >
                    {day.overallPercentage}%
                  </span>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Dias Mais Livres (Oportunidades de Encaixe) */}
        <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm">
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-2">
              <div className="w-8 h-8 rounded-lg bg-[#5DFF3F]/20 text-black flex items-center justify-center font-bold">
                <Sparkles className="w-4 h-4 text-emerald-700" />
              </div>
              <div>
                <h3 className="font-extrabold text-slate-900 text-sm">Dias Mais Livres (Melhores para Encaixe)</h3>
                <p className="text-xs text-slate-500">Datas com maior capacidade ociosa para novos pedidos</p>
              </div>
            </div>
            <button
              onClick={onNavigateToSimulator}
              className="text-xs font-bold text-emerald-700 hover:text-emerald-900 hover:underline"
            >
              Simular novo
            </button>
          </div>

          <div className="space-y-2.5">
            {topFreeDays.map((day) => (
              <div
                key={day.date}
                onClick={() => onSelectDayDetails(day)}
                className="p-3 rounded-xl bg-slate-50 hover:bg-emerald-50/50 border border-slate-200/80 flex items-center justify-between cursor-pointer transition-colors"
              >
                <div className="flex items-center gap-3">
                  <div className="w-10 text-center">
                    <span className="block text-[10px] font-bold text-slate-400 uppercase">
                      {day.dayOfWeek.slice(0, 3)}
                    </span>
                    <span className="block text-sm font-black text-slate-800">
                      {formatShortDate(day.date)}
                    </span>
                  </div>
                  <div className="border-l border-slate-200 pl-3">
                    <p className="text-xs font-bold text-slate-800">
                      {day.totalPieces} peças alocadas
                    </p>
                    <p className="text-[11px] text-emerald-700 font-medium">
                      Capacidade livre: {Math.max(0, 100 - day.overallPercentage)}% disponível
                    </p>
                  </div>
                </div>

                <div className="text-right">
                  <span className="inline-block px-2.5 py-1 rounded-full text-xs font-black bg-[#5DFF3F]/20 text-black border border-[#5DFF3F]/50">
                    {day.overallPercentage}% ocupado
                  </span>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Capacidade e Eficiência por Setor Industrial */}
      <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-5">
          <div>
            <h3 className="font-extrabold text-slate-900 text-base">Capacidade e Parâmetros dos Setores DK</h3>
            <p className="text-xs text-slate-500">
              Limites operacionais diários utilizados pelo algoritmo de distribuição e balanceamento de carga
            </p>
          </div>
          <span className="text-xs font-semibold px-2.5 py-1 rounded-md bg-slate-100 text-slate-600 self-start sm:self-auto">
            {sectors.length} setores configurados
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {sectors.map((sec) => {
            const isOrderUnit = sec.unit === 'pedidos';
            return (
              <div
                key={sec.id}
                className="p-4 rounded-xl border border-slate-200 bg-slate-50/50 hover:bg-slate-50 transition-colors"
              >
                <div className="flex items-center justify-between">
                  <span className="font-bold text-sm text-slate-900">{sec.name}</span>
                  <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-slate-200 text-slate-700 uppercase">
                    {sec.key}
                  </span>
                </div>

                <div className="mt-3 flex items-baseline justify-between">
                  <span className="text-2xl font-black text-slate-900">
                    {sec.dailyCapacity}{' '}
                    <span className="text-xs text-slate-500 font-semibold">{sec.unit}/dia</span>
                  </span>
                  <span className="text-xs text-slate-500 flex items-center gap-1 font-medium">
                    <Users className="w-3.5 h-3.5" />
                    {sec.activeEmployeesCount} op.
                  </span>
                </div>

                <div className="mt-2 pt-2 border-t border-slate-200/80 text-[11px] text-slate-500 flex items-center justify-between">
                  <span>Tempo padrão:</span>
                  <strong className="text-slate-700">
                    {sec.standardMinutesPerUnit} min/{sec.unit === 'pedidos' ? 'pedido' : 'peça'}
                  </strong>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};
