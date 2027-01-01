import React, { useState, useEffect } from 'react';
import { ProductionOrder, TimelineStepRecord, Employee } from '../types.ts';
import { formatBrazilianDate } from '../utils/dateUtils.ts';
import { createDefaultTimeline } from '../data/defaults.ts';
import { X, Save, CheckCircle2 } from 'lucide-react';

interface OrderTimelineModalProps {
  order: ProductionOrder | null;
  onClose: () => void;
  onUpdateOrder: (updatedOrder: ProductionOrder) => void;
  employees: Employee[];
}

export const OrderTimelineModal: React.FC<OrderTimelineModalProps> = ({
  order,
  onClose,
  onUpdateOrder,
}) => {
  const [steps, setSteps] = useState<TimelineStepRecord[]>([]);
  const [hasChanges, setHasChanges] = useState<boolean>(false);

  useEffect(() => {
    if (order) {
      const initialSteps =
        order.timeline && order.timeline.length > 0
          ? order.timeline
          : createDefaultTimeline(order.saleDate, order.promisedDeadline, order.seller, order.technique);
      setSteps(initialSteps);
      setHasChanges(false);
    }
  }, [order]);

  if (!order) return null;

  const handleStepChange = (index: number, field: keyof TimelineStepRecord, value: any) => {
    const updated = [...steps];
    updated[index] = {
      ...updated[index],
      [field]: value,
    };
    setSteps(updated);
    setHasChanges(true);
  };

  const handleSaveTimeline = () => {
    const updatedOrder: ProductionOrder = {
      ...order,
      timeline: steps,
      updatedAt: new Date().toISOString(),
    };
    onUpdateOrder(updatedOrder);
    setHasChanges(false);
  };

  const totalTimeSpentHours = steps.reduce((sum, s) => sum + (Number(s.timeSpentHours) || 0), 0);
  const completedStepsCount = steps.filter((s) => s.status === 'Concluído').length;
  const progressPercent = steps.length > 0 ? Math.round((completedStepsCount / steps.length) * 100) : 0;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-2 sm:p-4 bg-black/70 backdrop-blur-xs overflow-y-auto">
      <div className="bg-white w-full max-w-4xl rounded-2xl shadow-2xl border border-slate-200 overflow-hidden my-2 sm:my-6 animate-in fade-in zoom-in-95 duration-200 flex flex-col max-h-[94vh]">
        {/* Header */}
        <div className="p-4 sm:p-5 bg-black text-white flex items-center justify-between gap-2 shrink-0">
          <div className="flex items-center gap-3 min-w-0">
            <span className="font-mono text-xs font-black px-2.5 py-1 rounded bg-[#5DFF3F] text-black shrink-0">
              {order.orderNumber}
            </span>
            <div className="min-w-0">
              <h2 className="text-base sm:text-lg font-extrabold tracking-tight truncate">
                Linha do Tempo: {order.client}
              </h2>
              <p className="text-xs text-neutral-400 truncate">
                {order.quantityPieces} peças • {order.type} • Prazo: {formatBrazilianDate(order.promisedDeadline)}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {hasChanges && (
              <button
                type="button"
                onClick={handleSaveTimeline}
                className="px-3 py-1.5 rounded-lg bg-[#5DFF3F] text-black font-bold text-xs flex items-center gap-1.5 shadow-sm active:scale-95 transition-all cursor-pointer min-h-[40px]"
              >
                <Save className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">Salvar Alterações</span>
              </button>
            )}
            <button
              type="button"
              onClick={onClose}
              className="p-2 rounded-lg text-neutral-400 hover:text-white hover:bg-neutral-800 transition-colors cursor-pointer min-h-[44px] min-w-[44px] flex items-center justify-center"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Barra de Progresso Geral */}
        <div className="px-4 sm:px-6 py-4 bg-neutral-900 border-b border-neutral-800 text-white flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs shrink-0">
          <div className="flex items-center gap-4">
            <div>
              <span className="text-neutral-400 block text-[10px] uppercase font-bold">Progresso Geral</span>
              <span className="font-black text-base sm:text-lg text-white">
                {completedStepsCount} de {steps.length} etapas ({progressPercent}%)
              </span>
            </div>

            <div className="hidden sm:block h-8 w-px bg-neutral-800" />

            <div>
              <span className="text-neutral-400 block text-[10px] uppercase font-bold">Tempo Total Investido</span>
              <span className="font-black text-base sm:text-lg text-[#5DFF3F]">
                {totalTimeSpentHours.toFixed(1)} horas
              </span>
            </div>
          </div>

          <div className="w-full sm:w-48 bg-neutral-800 h-2.5 rounded-full overflow-hidden">
            <div
              className="bg-[#5DFF3F] h-full rounded-full transition-all duration-300"
              style={{ width: `${progressPercent}%` }}
            />
          </div>
        </div>

        {/* Conteúdo Principal: Steps da Timeline */}
        <div className="p-4 sm:p-6 flex-1 overflow-y-auto space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {steps.map((step, idx) => {
              const isCompleted = step.status === 'Concluído';
              const isInProgress = step.status === 'Em andamento';

              return (
                <div
                  key={step.stage}
                  className={`p-4 rounded-xl border-2 transition-all ${
                    isCompleted
                      ? 'border-emerald-200 bg-emerald-50/40'
                      : isInProgress
                      ? 'border-black bg-slate-50 shadow-md ring-1 ring-black'
                      : 'border-slate-200 bg-white'
                  }`}
                >
                  <div className="flex items-center justify-between mb-3 gap-2">
                    <div className="flex items-center gap-2 min-w-0">
                      <span
                        className={`w-6 h-6 rounded-full flex items-center justify-center text-xs font-black shrink-0 ${
                          isCompleted
                            ? 'bg-emerald-600 text-white'
                            : isInProgress
                            ? 'bg-black text-[#5DFF3F]'
                            : 'bg-slate-200 text-slate-700'
                        }`}
                      >
                        {idx + 1}
                      </span>
                      <h3 className="font-extrabold text-sm text-slate-900 truncate">{step.label}</h3>
                    </div>

                    <select
                      value={step.status}
                      onChange={(e) => handleStepChange(idx, 'status', e.target.value)}
                      className={`text-[11px] font-bold px-2 py-1 rounded-md border shrink-0 ${
                        isCompleted
                          ? 'bg-emerald-100 text-emerald-800 border-emerald-300'
                          : isInProgress
                          ? 'bg-black text-[#5DFF3F] border-black'
                          : 'bg-slate-100 text-slate-700 border-slate-300'
                      }`}
                    >
                      <option value="Pendente">Pendente</option>
                      <option value="Em andamento">Em andamento</option>
                      <option value="Concluído">Concluído</option>
                    </select>
                  </div>

                  <div className="grid grid-cols-2 gap-2.5 text-xs">
                    <div>
                      <label className="text-[10px] font-bold text-slate-500 block mb-0.5">Responsável</label>
                      <input
                        type="text"
                        placeholder="Nome do operador"
                        value={step.responsibleName}
                        onChange={(e) => handleStepChange(idx, 'responsibleName', e.target.value)}
                        className="w-full px-2.5 py-1.5 rounded-lg border border-slate-300 font-medium text-slate-900 focus:outline-hidden focus:ring-1 focus:ring-black"
                      />
                    </div>

                    <div>
                      <label className="text-[10px] font-bold text-slate-500 block mb-0.5">Data</label>
                      <input
                        type="date"
                        value={step.date}
                        onChange={(e) => handleStepChange(idx, 'date', e.target.value)}
                        className="w-full px-2.5 py-1.5 rounded-lg border border-slate-300 font-medium text-slate-900 focus:outline-hidden focus:ring-1 focus:ring-black"
                      />
                    </div>

                    <div>
                      <label className="text-[10px] font-bold text-slate-500 block mb-0.5">Hora</label>
                      <input
                        type="time"
                        value={step.time}
                        onChange={(e) => handleStepChange(idx, 'time', e.target.value)}
                        className="w-full px-2.5 py-1.5 rounded-lg border border-slate-300 font-medium text-slate-900 focus:outline-hidden focus:ring-1 focus:ring-black"
                      />
                    </div>

                    <div>
                      <label className="text-[10px] font-bold text-slate-500 block mb-0.5">Tempo Gasto (horas)</label>
                      <input
                        type="number"
                        step="0.1"
                        min="0"
                        placeholder="Ex: 1.5"
                        value={step.timeSpentHours || ''}
                        onChange={(e) => handleStepChange(idx, 'timeSpentHours', Number(e.target.value))}
                        className="w-full px-2.5 py-1.5 rounded-lg border border-slate-300 font-black text-slate-900 focus:outline-hidden focus:ring-1 focus:ring-black"
                      />
                    </div>
                  </div>

                  <div className="mt-2.5">
                    <input
                      type="text"
                      placeholder="Observações da etapa (opcional)"
                      value={step.notes || ''}
                      onChange={(e) => handleStepChange(idx, 'notes', e.target.value)}
                      className="w-full px-2.5 py-1 rounded-md border border-slate-200 text-[11px] text-slate-600 focus:outline-hidden focus:ring-1 focus:ring-black"
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Rodapé */}
        <div className="p-4 bg-slate-50 border-t border-slate-200 flex items-center justify-between gap-2 shrink-0">
          <div className="text-xs text-slate-500">
            {hasChanges ? (
              <span className="text-amber-600 font-bold">Existem alterações pendentes.</span>
            ) : (
              <span>Todas as etapas sincronizadas.</span>
            )}
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-xl text-slate-700 hover:bg-slate-200 font-bold text-xs transition-colors cursor-pointer min-h-[44px]"
            >
              Fechar
            </button>
            <button
              type="button"
              onClick={handleSaveTimeline}
              className="px-5 py-2 rounded-xl bg-black hover:bg-neutral-800 text-[#5DFF3F] font-black text-xs flex items-center gap-1.5 transition-all shadow-md active:scale-95 cursor-pointer min-h-[44px]"
            >
              <CheckCircle2 className="w-4 h-4 text-[#5DFF3F]" />
              <span>Salvar Linha do Tempo</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
