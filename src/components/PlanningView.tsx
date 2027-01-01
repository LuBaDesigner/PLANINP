import React, { useState } from 'react';
import {
  DayOccupancy,
  SectorCapacity,
  Employee,
  ProductionOrder,
  SectorKey,
  OrderStatus,
} from '../types.ts';
import { formatBrazilianDate, formatShortDate, diffDays } from '../utils/dateUtils.ts';
import {
  Layers,
  Flame,
  CheckCircle2,
  AlertTriangle,
  Users,
  Activity,
  Calendar,
  Sparkles,
  TrendingDown,
  TrendingUp,
  BarChart3,
  HelpCircle,
} from 'lucide-react';

interface PlanningViewProps {
  occupancy60Days: DayOccupancy[];
  sectors: SectorCapacity[];
  employees: Employee[];
  orders: ProductionOrder[];
  systemDate: string;
  onSelectDay: (day: DayOccupancy) => void;
}

export const PlanningView: React.FC<PlanningViewProps> = ({
  occupancy60Days,
  sectors,
  employees,
  orders,
  systemDate,
  onSelectDay,
}) => {
  const [selectedSectorKey, setSelectedSectorKey] = useState<SectorKey | 'ALL'>('ALL');

  // Filtrar dias úteis (não-domingo) para rankings de capacidade
  const workDays = occupancy60Days.filter((d) => {
    const isSun = new Date(d.date + 'T00:00:00').getDay() === 0;
    return !isSun;
  });

  // Ranking dias mais carregados
  const topLoaded = [...workDays].sort((a, b) => b.overallPercentage - a.overallPercentage).slice(0, 7);

  // Ranking dias mais livres
  const topFree = [...workDays].sort((a, b) => a.overallPercentage - b.overallPercentage).slice(0, 7);

  // Previsão de Gargalos
  // Identifica setores que ultrapassam 85% em qualquer dia dos próximos 60 dias
  const sectorBottleneckCounts: Record<SectorKey, { name: string; criticalDaysCount: number; maxPercent: number }> = {
    ARTE: { name: 'Arte', criticalDaysCount: 0, maxPercent: 0 },
    IMPRESSAO: { name: 'Impressão Plotter', criticalDaysCount: 0, maxPercent: 0 },
    CORTE: { name: 'Corte', criticalDaysCount: 0, maxPercent: 0 },
    SERIGRAFIA: { name: 'Serigrafia', criticalDaysCount: 0, maxPercent: 0 },
    SUBLIMACAO: { name: 'Sublimação', criticalDaysCount: 0, maxPercent: 0 },
    COSTURA: { name: 'Costura', criticalDaysCount: 0, maxPercent: 0 },
    ACABAMENTO: { name: 'Acabamento', criticalDaysCount: 0, maxPercent: 0 },
    SEPARACAO: { name: 'Separação & Expedição', criticalDaysCount: 0, maxPercent: 0 },
  };

  occupancy60Days.forEach((day) => {
    (Object.keys(day.sectors) as SectorKey[]).forEach((key) => {
      const sec = day.sectors[key];
      if (sec) {
        if (sec.percentage > sectorBottleneckCounts[key].maxPercent) {
          sectorBottleneckCounts[key].maxPercent = sec.percentage;
        }
        if (sec.percentage >= 85) {
          sectorBottleneckCounts[key].criticalDaysCount++;
        }
      }
    });
  });

  // Previsão de Atrasos: Pedidos ativos cujo prazo final é menor do que a data agendada de produção + tempo estimado
  const delayedRiskOrders = orders.filter((o) => {
    if (o.status === OrderStatus.CONCLUIDO) return false;
    if (!o.promisedDeadline || !o.scheduledDate) return false;
    const daysUntilDeadline = diffDays(o.promisedDeadline, systemDate);
    const scheduledDays = diffDays(o.scheduledDate, systemDate);
    return scheduledDays >= daysUntilDeadline;
  });

  return (
    <div className="space-y-6">
      {/* Header do Painel Exclusivo de Planejamento */}
      <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-black text-[#5DFF3F] text-xs font-bold mb-2">
            <Layers className="w-3.5 h-3.5" />
            <span>Módulo de Inteligência Operacional</span>
          </div>
          <h2 className="text-2xl font-black text-slate-900 tracking-tight">
            Planejamento e Previsão de Gargalos DK
          </h2>
          <p className="text-xs text-slate-500 mt-1 max-w-2xl">
            Visão preditiva da linha fabril para os próximos 60 dias: mapa de calor, capacidade restante por setor e equilíbrio entre operadores.
          </p>
        </div>

        <div className="flex items-center gap-3">
          <div className="p-3 bg-slate-50 rounded-xl border border-slate-200 text-right">
            <span className="text-[10px] uppercase font-bold text-slate-400 block">Risco de Atraso Previsto</span>
            <span
              className={`text-lg font-black ${
                delayedRiskOrders.length > 0 ? 'text-red-600' : 'text-emerald-600'
              }`}
            >
              {delayedRiskOrders.length} pedido(s)
            </span>
          </div>
        </div>
      </div>

      {/* 1. MAPA DE CALOR (HEATMAP) DOS PRÓXIMOS 60 DIAS */}
      <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-4">
          <div>
            <h3 className="font-extrabold text-base text-slate-900 flex items-center gap-2">
              <Activity className="w-4 h-4 text-black" />
              <span>Mapa de Calor de Ocupação (Heatmap 60 Dias)</span>
            </h3>
            <p className="text-xs text-slate-500">
              Passe o mouse ou clique em qualquer célula para inspecionar os detalhes da carga diária
            </p>
          </div>

          {/* Legenda de Cores do Heatmap */}
          <div className="flex items-center gap-2 text-xs font-semibold">
            <div className="flex items-center gap-1">
              <span className="w-3 h-3 rounded bg-[#5DFF3F] border border-black/20" />
              <span className="text-slate-600">&lt;50%</span>
            </div>
            <div className="flex items-center gap-1">
              <span className="w-3 h-3 rounded bg-amber-400" />
              <span className="text-slate-600">50-75%</span>
            </div>
            <div className="flex items-center gap-1">
              <span className="w-3 h-3 rounded bg-orange-500" />
              <span className="text-slate-600">75-90%</span>
            </div>
            <div className="flex items-center gap-1">
              <span className="w-3 h-3 rounded bg-red-600" />
              <span className="text-slate-600">&gt;90%</span>
            </div>
          </div>
        </div>

        {/* Grade do Heatmap */}
        <div className="grid grid-cols-6 sm:grid-cols-10 md:grid-cols-12 lg:grid-cols-15 gap-2">
          {occupancy60Days.map((day) => {
            const isSun = new Date(day.date + 'T00:00:00').getDay() === 0;

            let bgClass = 'bg-[#5DFF3F]/30 hover:bg-[#5DFF3F] text-emerald-950';
            if (isSun) {
              bgClass = 'bg-slate-100 text-slate-400 opacity-60';
            } else if (day.overallPercentage > 100) {
              bgClass = 'bg-red-600 text-white animate-pulse';
            } else if (day.overallPercentage >= 90) {
              bgClass = 'bg-red-500 text-white';
            } else if (day.overallPercentage >= 75) {
              bgClass = 'bg-orange-500 text-white';
            } else if (day.overallPercentage >= 50) {
              bgClass = 'bg-amber-400 text-black';
            }

            return (
              <div
                key={day.date}
                onClick={() => onSelectDay(day)}
                title={`${formatBrazilianDate(day.date)}: ${day.overallPercentage}% de ocupação (${day.totalPieces} peças)`}
                className={`p-2 rounded-xl text-center cursor-pointer transition-all hover:scale-105 border border-slate-200/60 flex flex-col justify-between min-h-[64px] ${bgClass}`}
              >
                <span className="text-[10px] font-bold block opacity-80">
                  {formatShortDate(day.date)}
                </span>
                <span className="text-xs font-black block my-auto">
                  {isSun ? 'Dom' : `${day.overallPercentage}%`}
                </span>
                <span className="text-[9px] font-medium block truncate opacity-90">
                  {isSun ? '-' : `${day.totalPieces}p`}
                </span>
              </div>
            );
          })}
        </div>
      </div>

      {/* 2. RANKINGS DOS DIAS MAIS LIVRES & MAIS CARREGADOS */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Ranking Mais Livres */}
        <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm">
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-2">
              <div className="w-8 h-8 rounded-lg bg-[#5DFF3F]/20 text-emerald-800 flex items-center justify-center font-bold">
                <TrendingDown className="w-4 h-4 text-emerald-700" />
              </div>
              <div>
                <h3 className="font-extrabold text-sm text-slate-900">Ranking: Dias Mais Livres</h3>
                <p className="text-xs text-slate-500">Janelas perfeitas para novos pedidos urgentes</p>
              </div>
            </div>
            <span className="text-xs font-bold text-emerald-700">Top 7 Datas</span>
          </div>

          <div className="space-y-2 text-xs">
            {topFree.map((day, idx) => (
              <div
                key={day.date}
                onClick={() => onSelectDay(day)}
                className="p-3 rounded-xl bg-slate-50 hover:bg-emerald-50/60 border border-slate-200/80 flex items-center justify-between cursor-pointer transition-colors"
              >
                <div className="flex items-center gap-3">
                  <span className="w-5 h-5 rounded-full bg-slate-200 text-slate-700 font-black text-[10px] flex items-center justify-center">
                    {idx + 1}
                  </span>
                  <div>
                    <span className="font-bold text-slate-800">
                      {formatBrazilianDate(day.date)} ({day.dayOfWeek})
                    </span>
                    <span className="text-slate-500 block text-[11px]">
                      Apenas {day.totalPieces} peças alocadas ({day.totalOrders} pedidos)
                    </span>
                  </div>
                </div>

                <div className="text-right">
                  <span className="px-2 py-0.5 rounded-full text-xs font-black bg-[#5DFF3F]/20 text-black border border-[#5DFF3F]/40">
                    {Math.max(0, 100 - day.overallPercentage)}% livre
                  </span>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Ranking Mais Carregados */}
        <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm">
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-2">
              <div className="w-8 h-8 rounded-lg bg-red-100 text-red-600 flex items-center justify-center">
                <TrendingUp className="w-4 h-4" />
              </div>
              <div>
                <h3 className="font-extrabold text-sm text-slate-900">Ranking: Dias Mais Carregados</h3>
                <p className="text-xs text-slate-500">Datas sob forte pressão ou risco de gargalo</p>
              </div>
            </div>
            <span className="text-xs font-bold text-red-600">Top 7 Datas</span>
          </div>

          <div className="space-y-2 text-xs">
            {topLoaded.map((day, idx) => (
              <div
                key={day.date}
                onClick={() => onSelectDay(day)}
                className="p-3 rounded-xl bg-slate-50 hover:bg-red-50/50 border border-slate-200/80 flex items-center justify-between cursor-pointer transition-colors"
              >
                <div className="flex items-center gap-3">
                  <span className="w-5 h-5 rounded-full bg-slate-200 text-slate-700 font-black text-[10px] flex items-center justify-center">
                    {idx + 1}
                  </span>
                  <div>
                    <span className="font-bold text-slate-800">
                      {formatBrazilianDate(day.date)} ({day.dayOfWeek})
                    </span>
                    <span className="text-slate-500 block text-[11px]">
                      {day.totalPieces} peças • {day.estimatedHours}h estimadas
                    </span>
                  </div>
                </div>

                <div className="text-right">
                  <span
                    className={`px-2 py-0.5 rounded-full text-xs font-black ${
                      day.overallPercentage > 100
                        ? 'bg-red-600 text-white'
                        : day.overallPercentage >= 90
                        ? 'bg-red-100 text-red-700'
                        : 'bg-amber-100 text-amber-800'
                    }`}
                  >
                    {day.overallPercentage}% ocupado
                  </span>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* 3. PREVISÃO DE GARGALOS POR SETOR & CAPACIDADE RESTANTE */}
      <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm">
        <h3 className="font-extrabold text-base text-slate-900 mb-2 flex items-center gap-2">
          <Flame className="w-4 h-4 text-black" />
          <span>Previsão de Gargalos e Capacidade Restante por Setor Industrial</span>
        </h3>
        <p className="text-xs text-slate-500 mb-5">
          Monitoramento preventivo dos postos de trabalho que podem atrasar a expedição dos pedidos
        </p>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {sectors.map((sec) => {
            const bottleneckInfo = sectorBottleneckCounts[sec.key];
            const maxPerc = bottleneckInfo?.maxPercent || 0;
            const critDays = bottleneckInfo?.criticalDaysCount || 0;

            return (
              <div
                key={sec.id}
                className={`p-4 rounded-xl border-2 transition-all ${
                  critDays > 0 ? 'border-amber-300 bg-amber-50/20' : 'border-slate-200 bg-white'
                }`}
              >
                <div className="flex items-center justify-between">
                  <h4 className="font-black text-sm text-slate-900">{sec.name}</h4>
                  <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-slate-100 text-slate-700 uppercase">
                    {sec.key}
                  </span>
                </div>

                <div className="my-3 flex items-baseline justify-between">
                  <div>
                    <span className="text-xs text-slate-400 font-medium">Pico de Ocupação:</span>
                    <p
                      className={`text-xl font-black ${
                        maxPerc >= 90
                          ? 'text-red-600'
                          : maxPerc >= 70
                          ? 'text-amber-600'
                          : 'text-emerald-600'
                      }`}
                    >
                      {maxPerc}%
                    </p>
                  </div>

                  <div className="text-right">
                    <span className="text-xs text-slate-400 font-medium">Capacidade Nominal:</span>
                    <p className="text-sm font-extrabold text-slate-800">
                      {sec.dailyCapacity} {sec.unit}/dia
                    </p>
                  </div>
                </div>

                <div className="pt-2 border-t border-slate-100 flex items-center justify-between text-xs">
                  <span className="text-slate-500">Dias críticos (&gt;85%):</span>
                  <span
                    className={`font-black px-2 py-0.5 rounded ${
                      critDays > 0 ? 'bg-amber-100 text-amber-900' : 'bg-slate-100 text-slate-700'
                    }`}
                  >
                    {critDays} dia(s)
                  </span>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* 4. CAPACIDADE RESTANTE POR FUNCIONÁRIO */}
      <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm">
        <div className="flex items-center justify-between mb-4">
          <div>
            <h3 className="font-extrabold text-base text-slate-900 flex items-center gap-2">
              <Users className="w-4 h-4 text-black" />
              <span>Disponibilidade e Capacidade Restante por Funcionário</span>
            </h3>
            <p className="text-xs text-slate-500">
              Distribuição estimada da equipe ativa e carga operacional
            </p>
          </div>
          <span className="text-xs font-bold px-2.5 py-1 rounded bg-slate-100 text-slate-700">
            {employees.filter((e) => e.active).length} colaboradores ativos
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-3 text-xs">
          {employees.map((emp) => (
            <div
              key={emp.id}
              className="p-3.5 rounded-xl border border-slate-200 bg-slate-50/60 hover:bg-slate-50 transition-colors"
            >
              <div className="flex items-start justify-between">
                <div>
                  <p className="font-black text-slate-900">{emp.name}</p>
                  <p className="text-[11px] text-slate-500 mt-0.5">{emp.role}</p>
                </div>
                <span className="w-2 h-2 rounded-full bg-[#5DFF3F]" title="Ativo" />
              </div>

              <div className="mt-3 pt-2 border-t border-slate-200 flex items-center justify-between text-[11px]">
                <span className="text-slate-500">Setor: <strong className="text-slate-800">{emp.sectorKey}</strong></span>
                <span className="font-bold text-slate-700">{emp.shift}</span>
              </div>

              <div className="mt-1 text-[11px] text-slate-500">
                Capacidade est.: <strong className="text-slate-800">{emp.dailyCapacityEstimated} un./dia</strong>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};
