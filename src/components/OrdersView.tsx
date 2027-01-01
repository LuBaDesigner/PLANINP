import React, { useState, useMemo, useEffect } from 'react';
import {
  ProductionOrder,
  OrderStatus,
  Priority,
  ItemType,
} from '../types.ts';
import { formatBrazilianDate, diffDays } from '../utils/dateUtils.ts';
import {
  Search,
  Plus,
  CheckCircle2,
  Flame,
  Layers,
  ChevronRight,
  Trash2,
  Check,
  X,
  RotateCcw,
} from 'lucide-react';

interface OrdersViewProps {
  orders: ProductionOrder[];
  onOpenNewOrderModal: () => void;
  onOpenTimelineModal?: (order: ProductionOrder) => void;
  onOpenStagesModal?: (order: ProductionOrder) => void;
  onAdvanceStage?: (order: ProductionOrder) => Promise<void> | void;
  onDeleteOrder: (orderId: string) => Promise<void> | void;
  onUpdateOrderStatus: (orderId: string, newStatus: OrderStatus) => Promise<void> | void;
  systemDate: string;
  initialStatusFilter?: string;
}

export const OrdersView: React.FC<OrdersViewProps> = ({
  orders,
  onOpenNewOrderModal,
  onOpenStagesModal,
  onAdvanceStage,
  onDeleteOrder,
  onUpdateOrderStatus,
  systemDate,
  initialStatusFilter,
}) => {
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedStatus, setSelectedStatus] = useState<string>(initialStatusFilter || 'ALL');
  const [selectedPriority, setSelectedPriority] = useState<string>('ALL');
  const [selectedType, setSelectedType] = useState<string>('ALL');
  const [selectedSeller, setSelectedSeller] = useState<string>('ALL');
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [advancingId, setAdvancingId] = useState<string | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);

  useEffect(() => {
    setSelectedStatus(initialStatusFilter || 'ALL');
  }, [initialStatusFilter]);

  const sellers = useMemo(() => {
    return Array.from(new Set(orders.map((o) => o.seller).filter(Boolean)));
  }, [orders]);

  const filteredOrders = useMemo(() => {
    return orders.filter((order) => {
      if (searchTerm.trim()) {
        const term = searchTerm.toLowerCase();
        const matchesClient = order.client.toLowerCase().includes(term);
        const matchesNumber = order.orderNumber.toLowerCase().includes(term);
        const matchesNotes = order.notes?.toLowerCase().includes(term);
        const matchesSeller = order.seller?.toLowerCase().includes(term);
        if (!matchesClient && !matchesNumber && !matchesNotes && !matchesSeller) {
          return false;
        }
      }

      if (selectedStatus === 'em_andamento') {
        if (order.status === OrderStatus.AGUARDANDO || order.status === OrderStatus.CONCLUIDO) {
          return false;
        }
      } else if (selectedStatus === 'atrasados') {
        const targetDate = order.limitDeadline || order.promisedDeadline;
        const isOverdue =
          Boolean(targetDate) &&
          order.status !== OrderStatus.CONCLUIDO &&
          diffDays(systemDate, targetDate) > 0;
        if (!isOverdue) return false;
      } else if (selectedStatus !== 'ALL' && order.status !== selectedStatus) {
        return false;
      }

      if (selectedPriority !== 'ALL' && order.priority !== selectedPriority) return false;
      if (selectedType !== 'ALL' && order.type !== selectedType) return false;
      if (selectedSeller !== 'ALL' && order.seller !== selectedSeller) return false;

      return true;
    });
  }, [orders, searchTerm, selectedStatus, selectedPriority, selectedType, selectedSeller, systemDate]);

  const hasActiveFilters =
    searchTerm.trim() !== '' ||
    selectedStatus !== 'ALL' ||
    selectedPriority !== 'ALL' ||
    selectedType !== 'ALL' ||
    selectedSeller !== 'ALL';

  const handleClearFilters = () => {
    setSearchTerm('');
    setSelectedStatus('ALL');
    setSelectedPriority('ALL');
    setSelectedType('ALL');
    setSelectedSeller('ALL');
  };

  const handleAdvanceClick = async (order: ProductionOrder) => {
    if (!onAdvanceStage || advancingId === order.id) return;
    setAdvancingId(order.id);
    try {
      await onAdvanceStage(order);
    } finally {
      setAdvancingId(null);
    }
  };

  const handleConfirmDelete = async (orderId: string) => {
    if (deletingId === orderId) return;
    setDeletingId(orderId);
    try {
      await onDeleteOrder(orderId);
      setConfirmDeleteId(null);
    } finally {
      setDeletingId(null);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header & Main Call to Action */}
      <div className="bg-white rounded-2xl p-4 sm:p-6 border border-slate-200/80 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <Layers className="w-6 h-6 text-emerald-600" />
            <h1 className="text-xl sm:text-2xl font-bold text-slate-900">
              Ordens de Produção & Acompanhamento
            </h1>
          </div>
          <p className="text-xs sm:text-sm text-slate-500 mt-1">
            Controle centralizado com marcação sequencial de etapas fabris ("Avançou? Check").
          </p>
        </div>

        <button
          onClick={onOpenNewOrderModal}
          className="inline-flex items-center justify-center gap-2 px-4 py-2.5 bg-emerald-600 hover:bg-emerald-700 active:bg-emerald-800 text-white text-sm font-semibold rounded-xl shadow-xs transition-colors cursor-pointer min-h-[44px]"
        >
          <Plus className="w-4 h-4" />
          <span>Cadastrar Novo Pedido</span>
        </button>
      </div>

      {/* Filter and Search Bar */}
      <div className="bg-white rounded-2xl border border-slate-200/80 p-4 shadow-xs space-y-3">
        <div className="relative">
          <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
          <input
            type="text"
            placeholder="Buscar por número do pedido, cliente, vendedor ou notas..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full pl-10 pr-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm text-slate-800 placeholder-slate-400 focus:outline-hidden focus:ring-2 focus:ring-emerald-500 focus:bg-white min-h-[44px]"
          />
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs">
          <div>
            <label className="block text-[11px] font-semibold text-slate-500 mb-1">Status</label>
            <select
              value={selectedStatus}
              onChange={(e) => setSelectedStatus(e.target.value)}
              className="w-full px-2.5 py-2 border border-slate-200 rounded-lg bg-white text-slate-700 focus:outline-hidden focus:ring-1 focus:ring-emerald-500 min-h-[40px]"
            >
              <option value="ALL">Todos os Status</option>
              <option value="em_andamento">Em Andamento (Fábrica)</option>
              <option value="atrasados">Atrasados (Críticos)</option>
              {Object.values(OrderStatus).map((s) => (
                <option key={s} value={s}>{s}</option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-[11px] font-semibold text-slate-500 mb-1">Prioridade</label>
            <select
              value={selectedPriority}
              onChange={(e) => setSelectedPriority(e.target.value)}
              className="w-full px-2.5 py-2 border border-slate-200 rounded-lg bg-white text-slate-700 focus:outline-hidden focus:ring-1 focus:ring-emerald-500 min-h-[40px]"
            >
              <option value="ALL">Todas Prioridades</option>
              {Object.values(Priority).map((p) => (
                <option key={p} value={p}>{p}</option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-[11px] font-semibold text-slate-500 mb-1">Modelo</label>
            <select
              value={selectedType}
              onChange={(e) => setSelectedType(e.target.value)}
              className="w-full px-2.5 py-2 border border-slate-200 rounded-lg bg-white text-slate-700 focus:outline-hidden focus:ring-1 focus:ring-emerald-500 min-h-[40px]"
            >
              <option value="ALL">Todos os Modelos</option>
              {Object.values(ItemType).map((t) => (
                <option key={t} value={t}>{t}</option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-[11px] font-semibold text-slate-500 mb-1">Vendedor</label>
            <select
              value={selectedSeller}
              onChange={(e) => setSelectedSeller(e.target.value)}
              className="w-full px-2.5 py-2 border border-slate-200 rounded-lg bg-white text-slate-700 focus:outline-hidden focus:ring-1 focus:ring-emerald-500 min-h-[40px]"
            >
              <option value="ALL">Todos os Vendedores</option>
              {sellers.map((s) => (
                <option key={s} value={s}>{s}</option>
              ))}
            </select>
          </div>
        </div>

        {hasActiveFilters && (
          <div className="flex items-center justify-between pt-1">
            <span className="text-[11px] text-slate-500">
              Filtros ativos exibindo {filteredOrders.length} de {orders.length} pedido(s)
            </span>
            <button
              type="button"
              onClick={handleClearFilters}
              className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-700 hover:text-emerald-800 cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Limpar filtros</span>
            </button>
          </div>
        )}
      </div>

      {/* Orders List (Mobile Cards & Desktop Rows) */}
      <div className="bg-white rounded-2xl border border-slate-200/80 shadow-xs overflow-hidden">
        <div className="p-3.5 sm:p-4 bg-slate-50/80 border-b border-slate-200 flex items-center justify-between text-xs font-semibold text-slate-600">
          <span>{filteredOrders.length} pedido(s) listado(s)</span>
          <span className="text-slate-400 hidden sm:inline">
            Clique no botão de Acompanhamento para marcar os checkpoints
          </span>
        </div>

        {filteredOrders.length === 0 ? (
          <div className="p-12 text-center text-slate-400">
            <Layers className="w-10 h-10 mx-auto mb-3 text-slate-300" />
            <p className="font-semibold text-slate-800 text-sm">Nenhum pedido encontrado.</p>
            <p className="text-xs text-slate-400 mt-1 max-w-sm mx-auto">
              {hasActiveFilters
                ? 'Tente remover ou alterar os filtros aplicados acima.'
                : 'Utilize o botão acima para registrar novos pedidos conectados ao banco de dados.'}
            </p>
          </div>
        ) : (
          <div className="divide-y divide-slate-100">
            {filteredOrders.map((order) => {
              const targetDeadline = order.limitDeadline || order.promisedDeadline;
              const isOverdue =
                Boolean(targetDeadline) &&
                diffDays(systemDate, targetDeadline) > 0 &&
                order.status !== OrderStatus.CONCLUIDO;
              const isDueToday =
                Boolean(order.promisedDeadline) &&
                diffDays(order.promisedDeadline, systemDate) === 0 &&
                order.status !== OrderStatus.CONCLUIDO;

              const stages = order.stages || [];
              const completedCount = stages.filter((s) => s.isCompleted).length;
              const totalCount = stages.length || 11;
              const nextPendingStage = stages.find((s) => !s.isCompleted);
              const isConfirmingDelete = confirmDeleteId === order.id;

              return (
                <div
                  key={order.id}
                  className={`p-4 sm:p-5 hover:bg-slate-50/70 transition-colors flex flex-col lg:flex-row lg:items-center justify-between gap-4 ${
                    isOverdue ? 'bg-rose-50/30' : ''
                  }`}
                >
                  {/* Left Column: Order details & Client */}
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 flex-wrap mb-1.5">
                      <span className="font-mono text-xs font-black px-2.5 py-1 rounded bg-slate-900 text-emerald-400">
                        {order.orderNumber}
                      </span>
                      <h3 className="font-bold text-sm sm:text-base text-slate-900 truncate">
                        {order.client}
                      </h3>

                      <span
                        className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                          order.priority === Priority.SUPER_URGENTE
                            ? 'bg-rose-100 text-rose-700'
                            : order.priority === Priority.URGENTE
                            ? 'bg-amber-100 text-amber-800'
                            : 'bg-slate-100 text-slate-700'
                        }`}
                      >
                        {order.priority}
                      </span>

                      {isOverdue && (
                        <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-rose-600 text-white flex items-center gap-1">
                          <Flame className="w-3 h-3" />
                          <span>Atrasado</span>
                        </span>
                      )}

                      {isDueToday && (
                        <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-amber-500 text-white">
                          Vence Hoje
                        </span>
                      )}
                    </div>

                    <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-slate-600">
                      <span className="font-bold text-slate-900">{order.quantityPieces} peças</span>
                      <span className="text-slate-400">•</span>
                      <span>{order.type}</span>
                      <span className="text-slate-400">•</span>
                      <span className="text-slate-500">{order.fabric}</span>
                      <span className="text-slate-400">•</span>
                      <span className="font-bold text-emerald-700">
                        R$ {Number(order.totalValue || 0).toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
                      </span>
                    </div>

                    <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-[11px] text-slate-500">
                      <span>Início: <strong className="text-slate-700">{formatBrazilianDate(order.scheduledDate)}</strong></span>
                      <span>Prazo Prometido: <strong className="text-slate-800">{formatBrazilianDate(order.promisedDeadline)}</strong></span>
                      {order.seller && <span>Vendedor: {order.seller}</span>}
                    </div>

                    {/* Checkpoints Tracker ("Avançou? Check") */}
                    <div className="mt-3 bg-slate-50 border border-slate-200/80 rounded-xl p-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                      <div>
                        <div className="flex items-center gap-2">
                          <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                          <span className="text-xs font-bold text-slate-800">
                            Etapa Atual: {order.currentStage ? order.currentStage.replace(/_/g, ' ') : 'PAGO'}
                          </span>
                          <span className="text-[11px] text-slate-400">
                            ({completedCount}/{totalCount} checkpoints)
                          </span>
                        </div>
                        {order.responsiblePerson && (
                          <span className="text-[11px] text-slate-500 block mt-0.5 ml-6">
                            Responsável: {order.responsiblePerson}
                          </span>
                        )}
                      </div>

                      <div className="flex items-center gap-2 self-start sm:self-auto flex-wrap">
                        {nextPendingStage && onAdvanceStage && (
                          <button
                            onClick={() => handleAdvanceClick(order)}
                            disabled={advancingId === order.id}
                            className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-emerald-600 hover:bg-emerald-700 disabled:opacity-60 text-white text-xs font-bold rounded-lg transition-colors cursor-pointer min-h-[38px]"
                            title="Avançar para a próxima etapa"
                          >
                            <Check className="w-3.5 h-3.5" />
                            <span>{advancingId === order.id ? 'Avançando...' : 'Check: Avançar'}</span>
                          </button>
                        )}

                        {onOpenStagesModal && (
                          <button
                            onClick={() => onOpenStagesModal(order)}
                            className="inline-flex items-center gap-1 px-3 py-1.5 bg-white hover:bg-slate-100 text-slate-700 border border-slate-200 text-xs font-semibold rounded-lg transition-colors cursor-pointer min-h-[38px]"
                          >
                            <span>Ver Todas as Etapas</span>
                            <ChevronRight className="w-3.5 h-3.5 text-slate-400" />
                          </button>
                        )}
                      </div>
                    </div>
                  </div>

                  {/* Right Column: Status select & Actions */}
                  <div className="flex items-center gap-2 self-end lg:self-center shrink-0 pt-2 lg:pt-0 border-t lg:border-t-0 border-slate-100 w-full lg:w-auto justify-between lg:justify-end">
                    <select
                      value={order.status}
                      onChange={(e) => onUpdateOrderStatus(order.id, e.target.value as OrderStatus)}
                      className="text-xs font-bold px-2.5 py-2 rounded-xl border border-slate-200 bg-white text-slate-800 focus:ring-1 focus:ring-emerald-500 min-h-[44px]"
                    >
                      {Object.values(OrderStatus).map((s) => (
                        <option key={s} value={s}>{s}</option>
                      ))}
                    </select>

                    {isConfirmingDelete ? (
                      <div className="flex items-center gap-1.5 bg-rose-50 border border-rose-200 rounded-xl px-2 py-1">
                        <button
                          type="button"
                          onClick={() => handleConfirmDelete(order.id)}
                          disabled={deletingId === order.id}
                          className="px-2.5 py-1.5 bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold rounded-lg cursor-pointer min-h-[36px] disabled:opacity-50"
                        >
                          {deletingId === order.id ? '...' : 'Excluir'}
                        </button>
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteId(null)}
                          className="p-1.5 text-slate-500 hover:text-slate-800 rounded-lg cursor-pointer min-h-[36px] min-w-[36px] flex items-center justify-center"
                          title="Cancelar exclusão"
                        >
                          <X className="w-4 h-4" />
                        </button>
                      </div>
                    ) : (
                      <button
                        type="button"
                        onClick={() => setConfirmDeleteId(order.id)}
                        className="p-2.5 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-xl transition-colors cursor-pointer min-h-[44px] min-w-[44px] flex items-center justify-center"
                        title="Excluir pedido"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
};
