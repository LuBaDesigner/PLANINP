import React, { useState, useEffect } from 'react';
import { DayOccupancy, ProductionOrder, SectorKey } from '../types.ts';
import { formatBrazilianDate, formatShortDate } from '../utils/dateUtils.ts';
import {
  Calendar as CalendarIcon,
  Layers,
  Flame,
  CheckCircle2,
  ArrowUpRight,
} from 'lucide-react';

interface CalendarViewProps {
  occupancy60Days: DayOccupancy[];
  systemDate: string;
  selectedDate?: string | null;
  onOpenOrderTimeline: (order: ProductionOrder) => void;
  onOpenNewOrderForDate: (dateStr: string) => void;
}

export const CalendarView: React.FC<CalendarViewProps> = ({
  occupancy60Days,
  systemDate,
  selectedDate,
  onOpenOrderTimeline,
  onOpenNewOrderForDate,
}) => {
  const [selectedDay, setSelectedDay] = useState<DayOccupancy | null>(
    (selectedDate && occupancy60Days.find((d) => d.date === selectedDate)) ||
      occupancy60Days.find((d) => d.date === systemDate) ||
      occupancy60Days[0] ||
      null
  );

  useEffect(() => {
    if (selectedDate) {
      const target = occupancy60Days.find((d) => d.date === selectedDate);
      if (target) {
        setSelectedDay(target);
        return;
      }
    }
    setSelectedDay((prev) => {
      if (prev) {
        const refreshed = occupancy60Days.find((d) => d.date === prev.date);
        if (refreshed) return refreshed;
      }
      return occupancy60Days.find((d) => d.date === systemDate) || occupancy60Days[0] || null;
    });
  }, [selectedDate, occupancy60Days, systemDate]);

  const [filterLevel, setFilterLevel] = useState<'all' | 'low' | 'medium' | 'high' | 'critical'>('all');

  const filteredDays = occupancy60Days.filter((day) => {
    if (filterLevel === 'all') return true;
    return day.occupancyLevel === filterLevel;
  });

  return (
    <div className="space-y-6">
      {/* Header com Legendas de Cores e Filtro */}
      <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-lg bg-black text-[#5DFF3F] flex items-center justify-center font-bold">
              <CalendarIcon className="w-4 h-4" />
            </div>
            <div>
              <h2 className="text-xl font-extrabold text-slate-900">
                Calendário Visual dos Próximos 60 Dias
              </h2>
              <p className="text-xs text-slate-500">
                Mapeamento da carga de produção diária e identificação imediata de capacidade ociosa
              </p>
            </div>
          </div>
        </div>

        {/* Legenda Estrita Solicitada */}
        <div className="flex flex-wrap items-center gap-2 text-xs">
          <button
            onClick={() => setFilterLevel('all')}
            className={`px-2.5 py-1 rounded-full font-bold transition-all border ${
              filterLevel === 'all'
                ? 'bg-black text-white border-black'
                : 'bg-slate-100 text-slate-600 border-slate-200'
            }`}
          >
            Todos (60d)
          </button>
          <button
            onClick={() => setFilterLevel('low')}
            className={`flex items-center gap-1.5 px-2.5 py-1 rounded-full font-bold transition-all border ${
              filterLevel === 'low'
                ? 'bg-[#5DFF3F] text-black border-[#5DFF3F] shadow-sm'
                : 'bg-emerald-50 text-emerald-800 border-emerald-200'
            }`}
          >
            <span className="w-2.5 h-2.5 rounded-full bg-[#5DFF3F] border border-black/20" />
            <span>Baixa (&lt;50%)</span>
          </button>
          <button
            onClick={() => setFilterLevel('medium')}
            className={`flex items-center gap-1.5 px-2.5 py-1 rounded-full font-bold transition-all border ${
              filterLevel === 'medium'
                ? 'bg-amber-400 text-black border-amber-400 shadow-sm'
                : 'bg-amber-50 text-amber-800 border-amber-200'
            }`}
          >
            <span className="w-2.5 h-2.5 rounded-full bg-amber-400" />
            <span>Média (50-75%)</span>
          </button>
          <button
            onClick={() => setFilterLevel('high')}
            className={`flex items-center gap-1.5 px-2.5 py-1 rounded-full font-bold transition-all border ${
              filterLevel === 'high'
                ? 'bg-orange-500 text-white border-orange-500 shadow-sm'
                : 'bg-orange-50 text-orange-800 border-orange-200'
            }`}
          >
            <span className="w-2.5 h-2.5 rounded-full bg-orange-500" />
            <span>Alta (75-90%)</span>
          </button>
          <button
            onClick={() => setFilterLevel('critical')}
            className={`flex items-center gap-1.5 px-2.5 py-1 rounded-full font-bold transition-all border ${
              filterLevel === 'critical'
                ? 'bg-red-600 text-white border-red-600 shadow-sm'
                : 'bg-red-50 text-red-800 border-red-200'
            }`}
          >
            <span className="w-2.5 h-2.5 rounded-full bg-red-600" />
            <span>Crítica (&gt;90%)</span>
          </button>
        </div>
      </div>

      {/* Grid Contínua dos 60 Dias */}
      <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 xl:grid-cols-7 gap-3">
        {filteredDays.map((day) => {
          const isSelected = selectedDay?.date === day.date;
          const isToday = day.date === systemDate;
          const isSun = new Date(day.date + 'T00:00:00').getDay() === 0;

          // Estilo de borda e cor do nível
          let badgeBg = 'bg-[#5DFF3F]/20 text-emerald-950 border-[#5DFF3F]/60';
          let borderAccent = 'border-slate-200';
          if (day.occupancyLevel === 'critical') {
            badgeBg = 'bg-red-100 text-red-900 border-red-300';
            borderAccent = 'border-red-400 shadow-sm shadow-red-100';
          } else if (day.occupancyLevel === 'high') {
            badgeBg = 'bg-orange-100 text-orange-900 border-orange-300';
            borderAccent = 'border-orange-300';
          } else if (day.occupancyLevel === 'medium') {
            badgeBg = 'bg-amber-100 text-amber-900 border-amber-300';
            borderAccent = 'border-amber-300';
          }

          return (
            <div
              key={day.date}
              onClick={() => setSelectedDay(day)}
              className={`p-3.5 rounded-2xl border transition-all cursor-pointer relative flex flex-col justify-between min-h-[120px] ${
                isSelected
                  ? 'ring-2 ring-black bg-white shadow-lg -translate-y-0.5'
                  : 'bg-white hover:border-slate-400 hover:shadow-md'
              } ${borderAccent} ${isSun ? 'opacity-65 bg-slate-50' : ''}`}
            >
              {/* Header do Dia */}
              <div className="flex items-start justify-between">
                <div>
                  <span className="text-[10px] font-bold text-slate-400 uppercase tracking-tight block">
                    {day.dayOfWeek.slice(0, 3)}
                  </span>
                  <span className="text-base font-black text-slate-900">
                    {formatShortDate(day.date)}
                  </span>
                </div>

                {isToday && (
                  <span className="text-[9px] font-black px-1.5 py-0.5 rounded bg-black text-[#5DFF3F] uppercase">
                    Hoje
                  </span>
                )}
              </div>

              {/* Centro: Peças e Pedidos */}
              <div className="my-2">
                <div className="flex items-baseline gap-1">
                  <span className="text-lg font-black text-slate-900">
                    {isSun ? 'Parada' : day.totalPieces}
                  </span>
                  {!isSun && <span className="text-[11px] text-slate-500 font-medium">peças</span>}
                </div>
                <p className="text-[11px] text-slate-500 truncate">
                  {day.totalOrders > 0
                    ? `${day.totalOrders} pedido(s)`
                    : isSun
                    ? 'Domingo'
                    : 'Livre para encaixe'}
                </p>
              </div>

              {/* Rodapé: Nível de Ocupação */}
              <div className="mt-auto pt-2 border-t border-slate-100 flex items-center justify-between">
                <span
                  className={`text-[11px] font-extrabold px-2 py-0.5 rounded-full border ${badgeBg}`}
                >
                  {isSun ? 'Folga' : `${day.overallPercentage}%`}
                </span>

                {day.bottlenecks.length > 0 && (
                  <span title="Gargalo detectado" className="inline-flex">
                    <Flame className="w-3.5 h-3.5 text-red-500" />
                  </span>
                )}
              </div>
            </div>
          );
        })}
      </div>

      {/* Modal / Gaveta de Detalhamento do Dia Selecionado */}
      {selectedDay && (
        <div className="bg-white rounded-2xl border-2 border-black p-6 shadow-xl relative animate-in fade-in slide-in-from-bottom-2 duration-200">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-4 border-b border-slate-200">
            <div>
              <div className="flex items-center gap-2">
                <span className="text-xs font-bold px-2.5 py-1 rounded-md bg-black text-[#5DFF3F] uppercase">
                  {selectedDay.dayOfWeek}
                </span>
                <h3 className="text-xl font-black text-slate-900">
                  Detalhamento de {formatBrazilianDate(selectedDay.date)}
                </h3>
              </div>
              <p className="text-xs text-slate-500 mt-1">
                Informações consolidadas de demanda, alocação por setor, clientes e mão de obra
              </p>
            </div>

            <div className="flex items-center gap-2">
              <button
                onClick={() => onOpenNewOrderForDate(selectedDay.date)}
                className="px-4 py-2 rounded-xl bg-[#5DFF3F] hover:bg-[#4be02f] text-black font-extrabold text-xs flex items-center gap-1.5 transition-all shadow-md shadow-[#5DFF3F]/20 active:scale-95"
              >
                <span>Agendar Pedido Neste Dia</span>
                <ArrowUpRight className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* Grid de Dados Conforme Requisitado */}
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3 my-5">
            <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200">
              <span className="text-[11px] font-bold text-slate-500 uppercase block">Quantidade de Pedidos</span>
              <span className="text-2xl font-black text-slate-900 mt-1 block">
                {selectedDay.totalOrders}
              </span>
            </div>

            <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200">
              <span className="text-[11px] font-bold text-slate-500 uppercase block">Quantidade de Peças</span>
              <span className="text-2xl font-black text-slate-900 mt-1 block">
                {selectedDay.totalPieces}
              </span>
            </div>

            <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200">
              <span className="text-[11px] font-bold text-slate-500 uppercase block">Carga Estimada</span>
              <span className="text-2xl font-black text-slate-900 mt-1 block">
                {selectedDay.estimatedHours}h
              </span>
            </div>

            <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200">
              <span className="text-[11px] font-bold text-slate-500 uppercase block">Funcionários Necessários</span>
              <span className="text-2xl font-black text-slate-900 mt-1 block">
                {selectedDay.requiredEmployees} op.
              </span>
            </div>

            <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200">
              <span className="text-[11px] font-bold text-slate-500 uppercase block">Nível de Ocupação</span>
              <span
                className={`text-2xl font-black mt-1 block ${
                  selectedDay.overallPercentage >= 90
                    ? 'text-red-600'
                    : selectedDay.overallPercentage >= 75
                    ? 'text-orange-600'
                    : selectedDay.overallPercentage >= 50
                    ? 'text-amber-600'
                    : 'text-emerald-600'
                }`}
              >
                {selectedDay.overallPercentage}%
              </span>
            </div>

            <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200">
              <span className="text-[11px] font-bold text-slate-500 uppercase block">Horas Previstas</span>
              <span className="text-2xl font-black text-slate-900 mt-1 block">
                {selectedDay.estimatedHours}h trab.
              </span>
            </div>
          </div>

          {/* Setores Envolvidos (Barras de Carga por Setor) */}
          <div className="my-5">
            <h4 className="font-extrabold text-sm text-slate-900 mb-3 flex items-center gap-2">
              <Layers className="w-4 h-4 text-black" />
              <span>Ocupação por Setor neste Dia</span>
            </h4>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
              {(Object.keys(selectedDay.sectors) as SectorKey[]).map((key) => {
                const sec = selectedDay.sectors[key];
                const isOver = sec.isOverloaded;
                return (
                  <div
                    key={key}
                    className={`p-3.5 rounded-xl border ${
                      isOver ? 'bg-red-50 border-red-300' : 'bg-slate-50 border-slate-200'
                    }`}
                  >
                    <div className="flex items-center justify-between text-xs font-bold mb-1.5">
                      <span className="text-slate-800">{sec.sectorName}</span>
                      <span
                        className={`font-black ${
                          isOver ? 'text-red-600' : sec.percentage >= 75 ? 'text-amber-600' : 'text-slate-700'
                        }`}
                      >
                        {sec.percentage}%
                      </span>
                    </div>

                    <div className="w-full bg-slate-200 h-2 rounded-full overflow-hidden mb-2">
                      <div
                        className={`h-full rounded-full transition-all ${
                          isOver
                            ? 'bg-red-600'
                            : sec.percentage >= 75
                            ? 'bg-amber-500'
                            : 'bg-[#5DFF3F]'
                        }`}
                        style={{ width: `${Math.min(100, sec.percentage)}%` }}
                      />
                    </div>

                    <div className="flex items-center justify-between text-[11px] text-slate-500">
                      <span>
                        Utilizado: <strong className="text-slate-700">{sec.used}</strong> {sec.unit}
                      </span>
                      <span>Capacidade: {sec.capacity} {sec.unit}</span>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Clientes e Pedidos Alocados */}
          <div className="mt-5 pt-4 border-t border-slate-200">
            <h4 className="font-extrabold text-sm text-slate-900 mb-3 flex items-center justify-between">
              <span>Clientes e Pedidos Agendados para este Dia ({selectedDay.orders.length})</span>
              {selectedDay.clientNames.length > 0 && (
                <span className="text-xs font-normal text-slate-500">
                  Clientes: {selectedDay.clientNames.join(', ')}
                </span>
              )}
            </h4>

            {selectedDay.orders.length === 0 ? (
              <div className="p-6 text-center text-slate-400 bg-slate-50 rounded-xl border border-dashed border-slate-200">
                <CheckCircle2 className="w-6 h-6 text-[#5DFF3F] mx-auto mb-1.5" />
                <p className="font-semibold text-slate-700 text-sm">Nenhum pedido agendado para esta data.</p>
                <p className="text-xs text-slate-400 mt-0.5">
                  Excelente dia para encaixe de novas ordens de serviço.
                </p>
              </div>
            ) : (
              <div className="divide-y divide-slate-100 border border-slate-200 rounded-xl overflow-hidden">
                {selectedDay.orders.map((order) => (
                  <div
                    key={order.id}
                    className="p-3.5 bg-white hover:bg-slate-50 flex flex-col sm:flex-row sm:items-center justify-between gap-3 transition-colors"
                  >
                    <div className="flex items-center gap-3">
                      <span className="font-black text-sm text-black px-2 py-1 rounded bg-slate-100 font-mono">
                        {order.orderNumber}
                      </span>
                      <div>
                        <p className="font-bold text-sm text-slate-900">{order.client}</p>
                        <p className="text-xs text-slate-500">
                          {order.quantityPieces} peças • {order.type} • Vendedor: {order.seller}
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center gap-3 self-end sm:self-auto">
                      <span
                        className={`text-xs font-bold px-2.5 py-1 rounded-full ${
                          order.priority === 'Super urgente'
                            ? 'bg-red-100 text-red-700'
                            : order.priority === 'Urgente'
                            ? 'bg-amber-100 text-amber-700'
                            : 'bg-slate-100 text-slate-700'
                        }`}
                      >
                        {order.priority}
                      </span>

                      <button
                        onClick={() => onOpenOrderTimeline(order)}
                        className="px-3 py-1.5 rounded-lg bg-black text-white hover:bg-neutral-800 text-xs font-semibold flex items-center gap-1 transition-colors cursor-pointer min-h-[38px]"
                      >
                        <span>Ver Etapas</span>
                        <ArrowUpRight className="w-3.5 h-3.5 text-[#5DFF3F]" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
