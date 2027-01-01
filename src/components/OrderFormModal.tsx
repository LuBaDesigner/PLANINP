import React, { useState, useEffect, useMemo } from 'react';
import {
  ItemType,
  FabricType,
  PrintTechnique,
  Priority,
  OrderStatus,
  DayOccupancy,
  SectorCapacity,
  SectorKey,
  ClientRecord,
  ProductRecord,
} from '../types.ts';
import {
  findBestProductionSlots,
  getEstimatedPiecePrice,
  getSectorMultipliers,
} from '../utils/productionEngine.ts';
import { addDays, formatBrazilianDate } from '../utils/dateUtils.ts';
import {
  X,
  Sparkles,
  AlertTriangle,
  CheckCircle2,
  User,
  ShoppingBag,
} from 'lucide-react';

export interface SimulationPrefill {
  pieces: number;
  deadline: string;
  priority: Priority;
  type: ItemType;
  fabric?: FabricType;
  technique?: PrintTechnique;
  scheduledDate: string;
}

interface OrderFormModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSaveOrder: (order: any) => Promise<void> | void;
  currentOccupancy: DayOccupancy[];
  sectors: SectorCapacity[];
  systemDate: string;
  initialScheduledDate?: string;
  existingOrdersCount: number;
  existingOrderNumbers?: string[];
  clients?: ClientRecord[];
  products?: ProductRecord[];
  initialClient?: ClientRecord | null;
  initialSimulationData?: SimulationPrefill | null;
}

function getNextOrderNumber(existingNumbers: string[], existingCount: number): string {
  let maxNum = 1000 + existingCount;
  for (const code of existingNumbers) {
    const match = code.match(/DK-(\d+)/i);
    if (match) {
      const n = parseInt(match[1], 10);
      if (!Number.isNaN(n) && n > maxNum) {
        maxNum = n;
      }
    }
  }
  return `DK-${maxNum + 1}`;
}

function buildGridForQuantity(total: number): Record<string, number> {
  const safeTotal = Math.max(1, total);
  const p = Math.round(safeTotal * 0.2);
  const m = Math.round(safeTotal * 0.4);
  const g = Math.round(safeTotal * 0.25);
  const gg = Math.max(0, safeTotal - p - m - g);
  return { '12': 0, '14': 0, P: p, M: m, G: g, GG: gg };
}

export const OrderFormModal: React.FC<OrderFormModalProps> = ({
  isOpen,
  onClose,
  onSaveOrder,
  currentOccupancy,
  sectors,
  systemDate,
  initialScheduledDate,
  existingOrdersCount,
  existingOrderNumbers = [],
  clients = [],
  products = [],
  initialClient,
  initialSimulationData,
}) => {
  // All hooks MUST be called unconditionally before any early return
  const [orderNumber, setOrderNumber] = useState('DK-1001');
  const [selectedClientId, setSelectedClientId] = useState<number | ''>('');
  const [clientName, setClientName] = useState('');
  const [phone, setPhone] = useState('');
  const [seller, setSeller] = useState('Comercial DK');
  const [saleDate, setSaleDate] = useState(systemDate);
  const [promisedDeadline, setPromisedDeadline] = useState(addDays(systemDate, 12));
  const [limitDeadline, setLimitDeadline] = useState(addDays(systemDate, 14));

  const [selectedProductId, setSelectedProductId] = useState<number | ''>('');
  const [type, setType] = useState<ItemType>(ItemType.CAMISA_BASICA);
  const [fabric, setFabric] = useState<FabricType>(FabricType.DRY_FIT);
  const [technique, setTechnique] = useState<PrintTechnique>(PrintTechnique.SUBLIMACAO_TOTAL);
  const [unitPrice, setUnitPrice] = useState<number>(38.0);

  const [grid, setGrid] = useState<Record<string, number>>({
    '12': 0,
    '14': 0,
    P: 20,
    M: 50,
    G: 30,
    GG: 10,
  });

  const [priority, setPriority] = useState<Priority>(Priority.NORMAL);
  const [scheduledDate, setScheduledDate] = useState<string>(addDays(systemDate, 4));
  const [notes, setNotes] = useState('');
  const [responsiblePerson, setResponsiblePerson] = useState('Carlos Silva (PCP)');
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  // Reset and prefill form every time modal opens
  useEffect(() => {
    if (!isOpen) return;

    setFormError(null);
    setSubmitting(false);
    setOrderNumber(getNextOrderNumber(existingOrderNumbers, existingOrdersCount));

    if (initialClient) {
      setSelectedClientId(initialClient.id);
      setClientName(initialClient.name);
      setPhone(initialClient.phone);
    } else if (clients.length > 0) {
      setSelectedClientId(clients[0].id);
      setClientName(clients[0].name);
      setPhone(clients[0].phone);
    } else {
      setSelectedClientId('');
      setClientName('');
      setPhone('');
    }

    setSeller('Comercial DK');
    setSaleDate(systemDate);

    if (initialSimulationData) {
      const simType = initialSimulationData.type || ItemType.CAMISA_BASICA;
      const simFabric = initialSimulationData.fabric || FabricType.DRY_FIT;
      const simTech = initialSimulationData.technique || PrintTechnique.SUBLIMACAO_TOTAL;
      setSelectedProductId('');
      setType(simType);
      setFabric(simFabric);
      setTechnique(simTech);
      setUnitPrice(getEstimatedPiecePrice(simType, simFabric, simTech));
      setGrid(buildGridForQuantity(initialSimulationData.pieces));
      setPriority(initialSimulationData.priority || Priority.NORMAL);
      setPromisedDeadline(initialSimulationData.deadline || addDays(systemDate, 12));
      setLimitDeadline(addDays(initialSimulationData.deadline || addDays(systemDate, 12), 2));
      setScheduledDate(initialSimulationData.scheduledDate || addDays(systemDate, 4));
    } else {
      if (products.length > 0) {
        const p = products[0];
        setSelectedProductId(p.id);
        setType(p.itemType as ItemType);
        setFabric(p.defaultFabric as FabricType);
        setTechnique(p.defaultTechnique as PrintTechnique);
        setUnitPrice(Number(p.basePrice) || 38.0);
      } else {
        setSelectedProductId('');
        setType(ItemType.CAMISA_BASICA);
        setFabric(FabricType.DRY_FIT);
        setTechnique(PrintTechnique.SUBLIMACAO_TOTAL);
        setUnitPrice(38.0);
      }
      setGrid({ '12': 0, '14': 0, P: 20, M: 50, G: 30, GG: 10 });
      setPriority(Priority.NORMAL);
      const defPromised = addDays(systemDate, 12);
      setPromisedDeadline(defPromised);
      setLimitDeadline(addDays(defPromised, 2));
      setScheduledDate(initialScheduledDate || addDays(systemDate, 4));
    }

    setNotes('');
    setResponsiblePerson('Carlos Silva (PCP)');
  }, [isOpen, initialClient, initialScheduledDate, initialSimulationData, systemDate]);

  const totalQuantity = useMemo(() => {
    return Object.values(grid).reduce((sum: number, val: number) => sum + (Number(val) || 0), 0);
  }, [grid]);

  // Live Slots Simulation
  const suggestions = useMemo(() => {
    if (!isOpen || totalQuantity <= 0) return [];
    return findBestProductionSlots(
      {
        quantityPieces: totalQuantity,
        promisedDeadline,
        priority,
        type,
        fabric,
        technique,
      },
      currentOccupancy,
      sectors,
      systemDate
    );
  }, [isOpen, totalQuantity, promisedDeadline, priority, type, fabric, technique, currentOccupancy, sectors, systemDate]);

  const bestSlot = suggestions[0];

  // Real sector-weighted occupancy forecast for the chosen scheduledDate
  const selectedDayMetrics = useMemo(() => {
    const found = currentOccupancy.find((d) => d.date === scheduledDate);
    if (!found) {
      return { current: 0, projected: 0, bottleneckSector: '' };
    }
    const multipliers = getSectorMultipliers(type, technique, fabric);
    let maxProjected = found.overallPercentage;
    let bottleneckSector = '';

    for (const key of Object.keys(found.sectors) as SectorKey[]) {
      const sec = found.sectors[key];
      const additional = sec.unit === 'pedidos' ? 1 : Math.round(totalQuantity * (multipliers[key] || 0));
      const newUsed = sec.used + additional;
      const pct = sec.capacity > 0 ? Math.round((newUsed / sec.capacity) * 100) : (newUsed > 0 ? 100 : 0);
      if (pct > maxProjected) {
        maxProjected = pct;
        bottleneckSector = sec.sectorName;
      }
    }

    return {
      current: found.overallPercentage,
      projected: maxProjected,
      bottleneckSector,
    };
  }, [currentOccupancy, scheduledDate, totalQuantity, type, technique, fabric]);

  if (!isOpen) return null;

  const handleClientChange = (clientIdStr: string) => {
    if (!clientIdStr) {
      setSelectedClientId('');
      setClientName('');
      setPhone('');
      return;
    }
    const cId = Number(clientIdStr);
    setSelectedClientId(cId);
    const found = clients.find((c) => c.id === cId);
    if (found) {
      setClientName(found.name);
      setPhone(found.phone);
    }
  };

  const handleProductChange = (prodIdStr: string) => {
    if (!prodIdStr) {
      setSelectedProductId('');
      return;
    }
    const pId = Number(prodIdStr);
    setSelectedProductId(pId);
    const prod = products.find((p) => p.id === pId);
    if (prod) {
      setType(prod.itemType as ItemType);
      setFabric(prod.defaultFabric as FabricType);
      setTechnique(prod.defaultTechnique as PrintTechnique);
      setUnitPrice(Number(prod.basePrice) || 38);
    }
  };

  const handleGridChange = (size: string, val: number) => {
    setGrid((prev) => ({
      ...prev,
      [size]: Math.max(0, val),
    }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);

    if (!orderNumber.trim()) {
      setFormError('Informe o código/número do pedido.');
      return;
    }
    if (!clientName.trim()) {
      setFormError('Por favor, selecione um cliente cadastrado ou informe o nome do cliente avulso.');
      return;
    }
    if (totalQuantity <= 0) {
      setFormError('A quantidade total de peças na grade deve ser maior que zero.');
      return;
    }
    if (!scheduledDate || !promisedDeadline) {
      setFormError('Informe a data de início da produção e o prazo prometido.');
      return;
    }

    const orderPayload = {
      orderNumber: orderNumber.trim(),
      clientId: selectedClientId ? Number(selectedClientId) : null,
      clientName: clientName.trim(),
      phone: phone.trim(),
      seller: seller.trim() || 'Comercial DK',
      saleDate,
      promisedDeadline,
      limitDeadline: limitDeadline || addDays(promisedDeadline, 2),
      quantityPieces: totalQuantity,
      itemType: type,
      fabric,
      technique,
      unitPrice,
      priority,
      status: OrderStatus.PRODUCAO,
      currentStage: 'PAGO',
      isPaid: true,
      scheduledDate,
      gridSizes: grid,
      notes,
      responsiblePerson: responsiblePerson.trim() || 'Encarregado Geral',
    };

    setSubmitting(true);
    try {
      await onSaveOrder(orderPayload);
      onClose();
    } catch (err: any) {
      setFormError(err?.message || 'Erro ao registrar pedido no servidor.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-2 sm:p-4 bg-slate-900/60 backdrop-blur-xs overflow-y-auto">
      <div className="bg-white w-full max-w-4xl rounded-2xl shadow-2xl border border-slate-200 overflow-hidden my-2 sm:my-6 animate-in fade-in zoom-in-95 duration-200 flex flex-col max-h-[94vh]">
        {/* Header */}
        <div className="px-4 sm:px-5 py-4 bg-slate-900 text-white flex items-center justify-between border-b border-slate-800 shrink-0">
          <div className="min-w-0">
            <div className="flex items-center gap-2 flex-wrap">
              <span className="font-mono text-xs font-black px-2.5 py-1 rounded bg-emerald-500 text-slate-950">
                {orderNumber}
              </span>
              <h2 className="text-base sm:text-lg font-bold truncate">Novo Pedido / Ordem de Produção</h2>
            </div>
            <p className="text-xs text-slate-400 mt-0.5 hidden sm:block">
              Cadastro com agendamento unificado, seleção de cliente e recomendação de capacidade em tempo real.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-2 text-slate-400 hover:text-white rounded-lg cursor-pointer min-h-[44px] min-w-[44px] flex items-center justify-center shrink-0"
            aria-label="Fechar modal"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Scrollable Form Body */}
        <form id="order-form-modal" onSubmit={handleSubmit} className="flex-1 overflow-y-auto p-4 sm:p-6 space-y-6">
          {formError && (
            <div className="p-3.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 text-xs font-semibold flex items-center gap-2">
              <AlertTriangle className="w-4 h-4 text-rose-600 shrink-0" />
              <span>{formError}</span>
            </div>
          )}

          {/* Seção 1: Cliente & Dados Comerciais */}
          <div className="space-y-3">
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-400 flex items-center gap-1.5">
              <User className="w-3.5 h-3.5 text-slate-500" />
              <span>1. Cliente & Vendas</span>
            </h3>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Código do Pedido *
                </label>
                <input
                  type="text"
                  required
                  value={orderNumber}
                  onChange={(e) => setOrderNumber(e.target.value)}
                  className="w-full px-3 py-2.5 border border-slate-200 rounded-xl text-sm font-mono font-bold text-slate-900 focus:ring-2 focus:ring-emerald-500 focus:outline-hidden min-h-[44px]"
                />
              </div>

              <div className="sm:col-span-2">
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Cliente Cadastrado no Banco
                </label>
                <select
                  value={selectedClientId}
                  onChange={(e) => handleClientChange(e.target.value)}
                  className="w-full px-3 py-2.5 border border-slate-200 rounded-xl text-sm focus:ring-2 focus:ring-emerald-500 focus:outline-hidden bg-white min-h-[44px]"
                >
                  <option value="">-- Cliente Avulso (digitar manualmente abaixo) --</option>
                  {clients.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name} {c.tradeName ? `(${c.tradeName})` : ''} - {c.phone}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Nome do Cliente / Empresa *
                </label>
                <input
                  type="text"
                  required
                  placeholder="Ex: Academia Performance ou Cliente Avulso"
                  value={clientName}
                  onChange={(e) => {
                    setClientName(e.target.value);
                    if (selectedClientId) {
                      const matched = clients.find((c) => c.id === selectedClientId);
                      if (matched && matched.name !== e.target.value) {
                        setSelectedClientId('');
                      }
                    }
                  }}
                  className="w-full px-3 py-2.5 border border-slate-200 rounded-xl text-sm focus:ring-2 focus:ring-emerald-500 focus:outline-hidden min-h-[44px]"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Telefone / WhatsApp
                </label>
                <input
                  type="text"
                  placeholder="(11) 98765-4321"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  className="w-full px-3 py-2.5 border border-slate-200 rounded-xl text-sm focus:ring-2 focus:ring-emerald-500 focus:outline-hidden min-h-[44px]"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Vendedor(a)</label>
                <input
                  type="text"
                  value={seller}
                  onChange={(e) => setSeller(e.target.value)}
                  className="w-full px-3 py-2.5 border border-slate-200 rounded-xl text-sm focus:ring-2 focus:ring-emerald-500 focus:outline-hidden min-h-[44px]"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Data da Venda</label>
                <input
                  type="date"
                  value={saleDate}
                  onChange={(e) => setSaleDate(e.target.value)}
                  className="w-full px-3 py-2.5 border border-slate-200 rounded-xl text-sm focus:ring-2 focus:ring-emerald-500 focus:outline-hidden min-h-[44px]"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Prazo Prometido *</label>
                <input
                  type="date"
                  required
                  value={promisedDeadline}
                  onChange={(e) => {
                    setPromisedDeadline(e.target.value);
                    setLimitDeadline(addDays(e.target.value, 2));
                  }}
                  className="w-full px-3 py-2.5 border border-slate-200 rounded-xl text-sm focus:ring-2 focus:ring-emerald-500 focus:outline-hidden font-bold text-slate-900 min-h-[44px]"
                />
              </div>
            </div>
          </div>

          {/* Seção 2: Modelo, Tecido e Grade de Tamanhos */}
          <div className="space-y-3 pt-3 border-t border-slate-100">
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-400 flex items-center gap-1.5">
              <ShoppingBag className="w-3.5 h-3.5 text-slate-500" />
              <span>2. Produto & Grade de Peças</span>
            </h3>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Modelo do Catálogo de Produtos
              </label>
              <select
                value={selectedProductId}
                onChange={(e) => handleProductChange(e.target.value)}
                className="w-full px-3 py-2.5 border border-slate-200 rounded-xl text-sm focus:ring-2 focus:ring-emerald-500 focus:outline-hidden bg-white font-medium min-h-[44px]"
              >
                <option value="">-- Modelo Personalizado / Outro --</option>
                {products.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name} - R$ {Number(p.basePrice).toFixed(2)} ({p.defaultFabric} / {p.defaultTechnique})
                  </option>
                ))}
              </select>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Tipo de Peça</label>
                <select
                  value={type}
                  onChange={(e) => setType(e.target.value as ItemType)}
                  className="w-full px-3 py-2.5 border border-slate-200 rounded-xl text-sm focus:ring-2 focus:ring-emerald-500 focus:outline-hidden bg-white min-h-[44px]"
                >
                  {Object.values(ItemType).map((t) => (
                    <option key={t} value={t}>{t}</option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Tecido</label>
                <select
                  value={fabric}
                  onChange={(e) => setFabric(e.target.value as FabricType)}
                  className="w-full px-3 py-2.5 border border-slate-200 rounded-xl text-sm focus:ring-2 focus:ring-emerald-500 focus:outline-hidden bg-white min-h-[44px]"
                >
                  {Object.values(FabricType).map((f) => (
                    <option key={f} value={f}>{f}</option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Técnica de Estampa</label>
                <select
                  value={technique}
                  onChange={(e) => setTechnique(e.target.value as PrintTechnique)}
                  className="w-full px-3 py-2.5 border border-slate-200 rounded-xl text-sm focus:ring-2 focus:ring-emerald-500 focus:outline-hidden bg-white min-h-[44px]"
                >
                  {Object.values(PrintTechnique).map((tech) => (
                    <option key={tech} value={tech}>{tech}</option>
                  ))}
                </select>
              </div>
            </div>

            {/* Grade de Tamanhos Interativa */}
            <div className="bg-slate-50 p-4 rounded-xl border border-slate-200/80">
              <div className="flex items-center justify-between mb-3">
                <span className="text-xs font-bold text-slate-800">
                  Grade de Tamanhos (Distribuição de Peças)
                </span>
                <span className="text-xs font-extrabold text-emerald-800 bg-emerald-100 px-2.5 py-1 rounded-lg">
                  Total: {totalQuantity} peças
                </span>
              </div>

              <div className="grid grid-cols-3 sm:grid-cols-6 gap-2">
                {['12', '14', 'P', 'M', 'G', 'GG'].map((size) => (
                  <div key={size} className="text-center">
                    <label className="block text-[11px] font-bold text-slate-500 uppercase mb-1">
                      {size}
                    </label>
                    <input
                      type="number"
                      min="0"
                      value={grid[size] || 0}
                      onChange={(e) => handleGridChange(size, parseInt(e.target.value, 10) || 0)}
                      className="w-full px-2 py-2 bg-white border border-slate-200 rounded-lg text-center font-bold text-sm text-slate-900 focus:ring-2 focus:ring-emerald-500 focus:outline-hidden min-h-[40px]"
                    />
                  </div>
                ))}
              </div>

              <div className="mt-3 pt-3 border-t border-slate-200/60 flex flex-wrap items-center justify-between gap-3 text-xs text-slate-600">
                <div className="flex items-center gap-2">
                  <span>Preço Unitário:</span>
                  <div className="relative">
                    <span className="absolute left-2.5 top-1/2 -translate-y-1/2 text-slate-400 font-bold">R$</span>
                    <input
                      type="number"
                      step="0.50"
                      min="0"
                      value={unitPrice}
                      onChange={(e) => setUnitPrice(parseFloat(e.target.value) || 0)}
                      className="w-28 pl-8 pr-2 py-1.5 bg-white border border-slate-200 rounded-lg font-bold text-slate-800 text-xs min-h-[38px]"
                    />
                  </div>
                </div>

                <div className="text-right ml-auto">
                  <span className="text-slate-400 block text-[11px]">Valor Total Estimado:</span>
                  <span className="text-sm font-black text-emerald-700">
                    R$ {(totalQuantity * unitPrice).toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
                  </span>
                </div>
              </div>
            </div>
          </div>

          {/* Seção 3: AGENDAMENTO INTELIGENTE UNIFICADO */}
          <div className="space-y-3 pt-3 border-t border-slate-100">
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-400 flex items-center gap-1.5">
              <Sparkles className="w-3.5 h-3.5 text-emerald-600" />
              <span>3. Agendamento & Capacidade Fabril Integrada</span>
            </h3>

            {bestSlot && (
              <div className="p-3.5 rounded-xl border border-emerald-200 bg-emerald-50/70 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="flex items-start gap-2.5">
                  <Sparkles className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                  <div>
                    <span className="text-xs font-bold text-emerald-950 block">
                      Data Recomendada pelo PCP: {formatBrazilianDate(bestSlot.suggestedDate)}
                    </span>
                    <span className="text-[11px] text-emerald-700 block">
                      {bestSlot.reason} • Carga pós-encaixe: {bestSlot.newDayOccupancyPercent}%
                    </span>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => setScheduledDate(bestSlot.suggestedDate)}
                  className="px-3.5 py-2 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold rounded-lg shadow-xs cursor-pointer shrink-0 transition-colors min-h-[44px] flex items-center justify-center gap-1"
                >
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  <span>Usar Data Recomendada</span>
                </button>
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Dia Planejado para Início da Produção *
                </label>
                <input
                  type="date"
                  required
                  value={scheduledDate}
                  onChange={(e) => setScheduledDate(e.target.value)}
                  className="w-full px-3 py-2.5 border border-slate-200 rounded-xl text-sm focus:ring-2 focus:ring-emerald-500 focus:outline-hidden font-bold text-slate-900 min-h-[44px]"
                />
              </div>

              <div className="p-3 rounded-xl border border-slate-200 bg-slate-50 flex items-center justify-between gap-2">
                <div>
                  <span className="text-[11px] text-slate-500 block">Ocupação do Dia Escolhido:</span>
                  <span className="text-xs font-bold text-slate-800">
                    {formatBrazilianDate(scheduledDate)}: {selectedDayMetrics.current}% atual
                  </span>
                </div>

                <div
                  className={`px-3 py-1.5 rounded-lg text-xs font-black shrink-0 ${
                    selectedDayMetrics.projected > 100
                      ? 'bg-rose-100 text-rose-800'
                      : selectedDayMetrics.projected >= 85
                      ? 'bg-amber-100 text-amber-800'
                      : 'bg-emerald-100 text-emerald-800'
                  }`}
                >
                  {selectedDayMetrics.projected > 100
                    ? `Sobrecarga (${selectedDayMetrics.projected}%)`
                    : `${selectedDayMetrics.projected}% Pós-Encaixe`}
                </div>
              </div>
            </div>

            {selectedDayMetrics.projected > 100 && (
              <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 text-xs flex items-center gap-2">
                <AlertTriangle className="w-4 h-4 text-rose-600 shrink-0" />
                <span>
                  Atenção: Este lote de {totalQuantity} peças eleva o pico setorial
                  {selectedDayMetrics.bottleneckSector ? ` (${selectedDayMetrics.bottleneckSector})` : ''} para{' '}
                  <strong>{selectedDayMetrics.projected}%</strong>.
                  {bestSlot && ` Considere utilizar a data recomendada (${formatBrazilianDate(bestSlot.suggestedDate)}).`}
                </span>
              </div>
            )}
          </div>

          {/* Seção 4: Observações e Responsável */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-3 border-t border-slate-100">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Responsável pelo Acompanhamento
              </label>
              <input
                type="text"
                value={responsiblePerson}
                onChange={(e) => setResponsiblePerson(e.target.value)}
                className="w-full px-3 py-2.5 border border-slate-200 rounded-xl text-sm focus:ring-2 focus:ring-emerald-500 focus:outline-hidden min-h-[44px]"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Prioridade de Produção
              </label>
              <select
                value={priority}
                onChange={(e) => setPriority(e.target.value as Priority)}
                className="w-full px-3 py-2.5 border border-slate-200 rounded-xl text-sm focus:ring-2 focus:ring-emerald-500 focus:outline-hidden bg-white min-h-[44px]"
              >
                <option value={Priority.NORMAL}>Normal</option>
                <option value={Priority.URGENTE}>Urgente</option>
                <option value={Priority.SUPER_URGENTE}>Super urgente</option>
              </select>
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Observações Técnicas / Instruções de Costura e Estampa
            </label>
            <textarea
              rows={2}
              placeholder="Ex: Reforço ombro a ombro, embalagem individual com etiqueta de tamanho..."
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              className="w-full px-3 py-2 border border-slate-200 rounded-xl text-sm focus:ring-2 focus:ring-emerald-500 focus:outline-hidden"
            />
          </div>
        </form>

        {/* Footer */}
        <div className="px-4 sm:px-5 py-3.5 bg-slate-50 border-t border-slate-200 flex items-center justify-between gap-3 shrink-0">
          <button
            type="button"
            onClick={onClose}
            disabled={submitting}
            className="px-4 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-200/60 rounded-xl cursor-pointer min-h-[44px]"
          >
            Cancelar
          </button>
          <button
            type="submit"
            form="order-form-modal"
            disabled={submitting}
            className="px-5 py-2.5 bg-emerald-600 hover:bg-emerald-700 active:bg-emerald-800 text-white text-xs sm:text-sm font-bold rounded-xl shadow-xs transition-colors cursor-pointer min-h-[44px] disabled:opacity-50"
          >
            {submitting ? 'Registrando...' : 'Confirmar e Registrar Pedido'}
          </button>
        </div>
      </div>
    </div>
  );
};
