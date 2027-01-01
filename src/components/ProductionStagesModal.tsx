import React, { useState, useEffect } from 'react';
import { ProductionOrder, OrderStageRecord } from '../types.ts';
import { api } from '../services/api.ts';
import {
  X,
  CheckCircle2,
  User,
  PackageCheck,
  AlertCircle,
} from 'lucide-react';
import { formatBrazilianDate } from '../utils/dateUtils.ts';

interface ProductionStagesModalProps {
  order: ProductionOrder | null;
  onClose: () => void;
  onOrderUpdated: (updatedOrder: ProductionOrder) => void;
}

export const ProductionStagesModal: React.FC<ProductionStagesModalProps> = ({
  order,
  onClose,
  onOrderUpdated,
}) => {
  const [responsibleName, setResponsibleName] = useState<string>('Encarregado Geral');
  const [loading, setLoading] = useState<boolean>(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    if (order) {
      setResponsibleName(order.responsiblePerson || 'Encarregado Geral');
      setErrorMsg(null);
    }
  }, [order?.id, order?.responsiblePerson]);

  if (!order) return null;

  const stages = order.stages || [];
  const completedCount = stages.filter((s) => s.isCompleted).length;
  const totalCount = stages.length || 11;
  const progressPercent = totalCount > 0 ? Math.round((completedCount / totalCount) * 100) : 0;

  const nextPendingStage = stages.find((s) => !s.isCompleted);

  const handleAdvanceStage = async () => {
    if (!nextPendingStage || loading) return;
    setLoading(true);
    setErrorMsg(null);
    try {
      const updated = await api.advanceStage(order.id, responsibleName);
      onOrderUpdated(updated);
    } catch (err: any) {
      setErrorMsg(err?.message || 'Erro ao avançar etapa');
    } finally {
      setLoading(false);
    }
  };

  const handleToggleStage = async (stage: OrderStageRecord) => {
    if (loading) return;
    setLoading(true);
    setErrorMsg(null);
    try {
      const updated = await api.toggleStage(order.id, stage.stageKey, !stage.isCompleted, responsibleName);
      onOrderUpdated(updated);
    } catch (err: any) {
      setErrorMsg(err?.message || 'Erro ao marcar etapa');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-2 sm:p-4 bg-slate-900/60 backdrop-blur-xs overflow-y-auto">
      <div className="bg-white w-full max-w-2xl rounded-2xl shadow-2xl border border-slate-200 overflow-hidden my-2 sm:my-6 animate-in fade-in zoom-in-95 duration-200 flex flex-col max-h-[94vh]">
        {/* Header */}
        <div className="p-4 sm:p-6 bg-slate-900 text-white flex items-start justify-between gap-3 shrink-0">
          <div className="min-w-0">
            <div className="flex items-center gap-2 flex-wrap">
              <span className="font-mono text-xs font-black px-2.5 py-1 rounded bg-emerald-500 text-slate-950">
                {order.orderNumber}
              </span>
              <span className="text-xs font-medium text-slate-300 bg-slate-800 px-2 py-0.5 rounded-md">
                {order.quantityPieces} peças • {order.type}
              </span>
            </div>
            <h2 className="text-base sm:text-lg font-bold mt-1.5 truncate text-white">
              Acompanhamento de Produção: {order.client}
            </h2>
            <p className="text-xs text-slate-400 mt-0.5">
              Prazo de Entrega: <strong className="text-slate-200">{formatBrazilianDate(order.promisedDeadline)}</strong> • Tecido: {order.fabric}
            </p>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="p-2 text-slate-400 hover:text-white rounded-lg cursor-pointer shrink-0 min-h-[44px] min-w-[44px] flex items-center justify-center"
            aria-label="Fechar"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Responsible Person & Quick Action */}
        <div className="p-4 sm:p-5 bg-slate-50 border-b border-slate-200/80 flex flex-col sm:flex-row sm:items-center justify-between gap-3 shrink-0">
          <div className="flex items-center gap-2 flex-wrap">
            <User className="w-4 h-4 text-slate-500 shrink-0" />
            <span className="text-xs text-slate-600">Responsável:</span>
            <input
              type="text"
              value={responsibleName}
              onChange={(e) => setResponsibleName(e.target.value)}
              className="text-xs font-bold text-slate-800 bg-white border border-slate-300 rounded-lg px-2.5 py-1.5 focus:ring-1 focus:ring-emerald-500 focus:outline-hidden min-h-[38px]"
              placeholder="Nome do Encarregado"
            />
          </div>

          {nextPendingStage ? (
            <button
              type="button"
              onClick={handleAdvanceStage}
              disabled={loading}
              className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-4 py-2.5 bg-emerald-600 hover:bg-emerald-700 active:bg-emerald-800 text-white text-xs sm:text-sm font-bold rounded-xl shadow-xs transition-colors cursor-pointer min-h-[44px] disabled:opacity-50"
            >
              <CheckCircle2 className="w-4 h-4 shrink-0" />
              <span className="truncate">Avançar: {nextPendingStage.stageName.replace(/^\d+\.\s*/, '')}</span>
            </button>
          ) : stages.length > 0 ? (
            <div className="inline-flex items-center gap-1.5 text-xs font-bold text-emerald-700 bg-emerald-100 px-3 py-2 rounded-xl">
              <PackageCheck className="w-4 h-4" />
              <span>Todas as etapas concluídas!</span>
            </div>
          ) : null}
        </div>

        {errorMsg && (
          <div className="mx-5 mt-3 p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 text-xs font-semibold flex items-center gap-2 shrink-0">
            <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
            <span>{errorMsg}</span>
          </div>
        )}

        {/* Progress Bar */}
        <div className="px-5 pt-4 shrink-0">
          <div className="flex items-center justify-between text-xs text-slate-600 mb-1.5">
            <span className="font-semibold">
              Progresso Fabril: {completedCount} de {totalCount} etapas
            </span>
            <span className="font-bold text-slate-900">{progressPercent}%</span>
          </div>
          <div className="w-full bg-slate-100 rounded-full h-2.5 overflow-hidden">
            <div
              className="bg-emerald-500 h-2.5 rounded-full transition-all duration-300"
              style={{ width: `${progressPercent}%` }}
            />
          </div>
        </div>

        {/* Sequential Stages Checklist */}
        <div className="p-4 sm:p-6 space-y-2 flex-1 overflow-y-auto">
          {stages.length === 0 ? (
            <div className="p-8 text-center text-slate-500 text-xs bg-slate-50 rounded-xl border border-dashed border-slate-200">
              Este pedido ainda não possui checkpoints sincronizados no servidor.
            </div>
          ) : (
            stages.map((st, idx) => {
              const isCompleted = st.isCompleted;
              const isCurrent = !isCompleted && (!stages[idx - 1] || stages[idx - 1].isCompleted);

              return (
                <button
                  type="button"
                  key={st.id || st.stageKey}
                  onClick={() => handleToggleStage(st)}
                  disabled={loading}
                  className={`w-full text-left p-3 sm:p-3.5 rounded-xl border transition-all cursor-pointer flex items-center justify-between gap-3 select-none min-h-[48px] disabled:opacity-70 ${
                    isCompleted
                      ? 'bg-emerald-50/60 border-emerald-200 text-slate-800 hover:bg-emerald-50'
                      : isCurrent
                      ? 'bg-amber-50/80 border-amber-300 shadow-2xs'
                      : 'bg-white border-slate-200 text-slate-500 hover:bg-slate-50'
                  }`}
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <div
                      className={`w-7 h-7 rounded-lg flex items-center justify-center shrink-0 transition-colors ${
                        isCompleted
                          ? 'bg-emerald-600 text-white'
                          : isCurrent
                          ? 'bg-amber-400 text-slate-950 font-bold'
                          : 'border-2 border-slate-300 text-slate-400'
                      }`}
                    >
                      {isCompleted ? (
                        <CheckCircle2 className="w-5 h-5" />
                      ) : (
                        <span className="text-xs font-bold">{st.sequence}</span>
                      )}
                    </div>

                    <div className="min-w-0">
                      <span
                        className={`text-xs sm:text-sm font-semibold block truncate ${
                          isCompleted ? 'text-slate-900 font-bold' : isCurrent ? 'text-amber-950 font-bold' : 'text-slate-600'
                        }`}
                      >
                        {st.stageName}
                      </span>
                      {st.completedAt && (
                        <span className="text-[11px] text-slate-400 block mt-0.5 truncate">
                          Concluído em {st.completedAt} {st.completedBy ? `por ${st.completedBy}` : ''}
                        </span>
                      )}
                    </div>
                  </div>

                  <div className="shrink-0 flex items-center gap-2">
                    {isCurrent && (
                      <span className="hidden sm:inline-block text-[11px] font-bold text-amber-800 bg-amber-200/70 px-2 py-0.5 rounded-md">
                        Etapa Atual
                      </span>
                    )}
                    <span
                      className={`text-xs font-bold px-2 py-1 rounded-md transition-colors ${
                        isCompleted
                          ? 'text-emerald-700 bg-emerald-100'
                          : 'text-slate-500 bg-slate-100'
                      }`}
                    >
                      {isCompleted ? 'Concluído ✓' : 'Check'}
                    </span>
                  </div>
                </button>
              );
            })
          )}
        </div>

        {/* Footer */}
        <div className="p-4 bg-slate-50 border-t border-slate-200 flex items-center justify-between gap-3 shrink-0">
          <p className="text-xs text-slate-500">
            Dica: Basta um clique na etapa para marcar ou desmarcar o check.
          </p>
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 bg-slate-800 hover:bg-slate-900 text-white text-xs font-semibold rounded-xl cursor-pointer min-h-[44px]"
          >
            Fechar
          </button>
        </div>
      </div>
    </div>
  );
};
