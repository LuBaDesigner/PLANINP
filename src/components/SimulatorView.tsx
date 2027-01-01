import React, { useState } from 'react';
import {
  DayOccupancy,
  SectorCapacity,
  ItemType,
  FabricType,
  PrintTechnique,
  Priority,
  SimulationInput,
} from '../types.ts';
import { runProductionSimulation, getEstimatedPiecePrice, getFabricTechniqueAdvice } from '../utils/productionEngine.ts';
import { addDays, formatBrazilianDate } from '../utils/dateUtils.ts';
import {
  Sparkles,
  Calendar,
  Layers,
  AlertTriangle,
  CheckCircle2,
  Flame,
  ArrowRight,
  TrendingUp,
  Percent,
  Clock,
  ShieldCheck,
  Tag,
  Info,
} from 'lucide-react';

interface SimulatorViewProps {
  occupancy60Days: DayOccupancy[];
  sectors: SectorCapacity[];
  systemDate: string;
  onConvertSimulationToOrder: (prefillData: {
    pieces: number;
    deadline: string;
    priority: Priority;
    type: ItemType;
    fabric?: FabricType;
    technique?: PrintTechnique;
    scheduledDate: string;
  }) => void;
}

export const SimulatorView: React.FC<SimulatorViewProps> = ({
  occupancy60Days,
  sectors,
  systemDate,
  onConvertSimulationToOrder,
}) => {
  const [pieces, setPieces] = useState<number>(250);
  const [deadline, setDeadline] = useState<string>(addDays(systemDate, 12));
  const [priority, setPriority] = useState<Priority>(Priority.NORMAL);
  const [type, setType] = useState<ItemType>(ItemType.CAMISA_BASICA);
  const [fabric, setFabric] = useState<FabricType>(FabricType.DRY_FIT);
  const [technique, setTechnique] = useState<PrintTechnique>(PrintTechnique.SUBLIMACAO_TOTAL);

  const estimatedPrice = getEstimatedPiecePrice(type, fabric, technique);
  const estimatedTotal = pieces * estimatedPrice;
  const fabricAdvice = getFabricTechniqueAdvice(fabric, technique);

  const simulationResult = runProductionSimulation(
    {
      quantityPieces: pieces,
      promisedDeadline: deadline,
      priority,
      type,
      technique,
      fabric,
    },
    occupancy60Days,
    sectors,
    systemDate
  );

  const bestOption = simulationResult.suggestions[0];
  const secondOption = simulationResult.suggestions[1];
  const thirdOption = simulationResult.suggestions[2];

  // Contagem de dias disponíveis no horizonte de 60 dias que comportariam o lote sem sobrecarga
  const availableDaysCount = occupancy60Days.filter((d) => {
    const isSun = new Date(d.date + 'T00:00:00').getDay() === 0;
    if (isSun) return false;
    return d.overallPercentage + Math.round((pieces / 600) * 100) <= 100;
  }).length;

  return (
    <div className="space-y-6">
      {/* Header do Simulador */}
      <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-black text-[#5DFF3F] flex items-center justify-center font-black">
            <Sparkles className="w-5 h-5" />
          </div>
          <div>
            <h2 className="text-xl font-extrabold text-slate-900 tracking-tight">
              Simulador Inteligente de Carga e Encaixe
            </h2>
            <p className="text-xs text-slate-500">
              Analise cenários para camisas, tecidos e técnicas (Serigrafia vs. Sublimação) antes de prometer prazos aos clientes
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 text-xs font-bold px-3 py-1.5 rounded-lg bg-slate-100 text-slate-700">
          <span>Dias com capacidade disponível no horizonte:</span>
          <strong className="text-black text-sm">{availableDaysCount} dias</strong>
        </div>
      </div>

      {/* Grid Principal: Parâmetros de Entrada à Esquerda, Resultados à Direita */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Coluna 1: Formulário do Simulador (Inputs) */}
        <div className="lg:col-span-5 bg-white p-6 rounded-2xl border border-slate-200 shadow-sm space-y-4 text-xs">
          <h3 className="font-extrabold text-sm text-slate-900 flex items-center gap-2 pb-3 border-b border-slate-100">
            <Layers className="w-4 h-4 text-black" />
            <span>Dados da Simulação Pré-Pedido</span>
          </h3>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block font-bold text-slate-700 mb-1">
                Quantidade de Peças
              </label>
              <div className="relative">
                <input
                  type="number"
                  min="1"
                  max="5000"
                  value={pieces}
                  onChange={(e) => setPieces(Math.max(1, Number(e.target.value)))}
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 font-black text-base text-slate-900 focus:outline-hidden focus:ring-2 focus:ring-black"
                />
                <span className="absolute right-2.5 top-2.5 text-slate-400 font-semibold text-[11px]">
                  peças
                </span>
              </div>
            </div>

            <div>
              <label className="block font-bold text-slate-700 mb-1">
                Prazo Desejado pelo Cliente
              </label>
              <input
                type="date"
                value={deadline}
                onChange={(e) => setDeadline(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-slate-300 font-bold text-slate-900 focus:outline-hidden focus:ring-2 focus:ring-black"
              />
            </div>
          </div>

          <div>
            <label className="block font-bold text-slate-700 mb-1">
              Modelo da Camisa
            </label>
            <select
              value={type}
              onChange={(e) => setType(e.target.value as ItemType)}
              className="w-full px-3 py-2 rounded-xl border border-slate-300 font-semibold text-slate-900 focus:outline-hidden focus:ring-2 focus:ring-black bg-white"
            >
              {Object.values(ItemType).map((t) => (
                <option key={t} value={t}>
                  {t}
                </option>
              ))}
            </select>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block font-bold text-slate-700 mb-1">
                Tipo de Tecido
              </label>
              <select
                value={fabric}
                onChange={(e) => setFabric(e.target.value as FabricType)}
                className="w-full px-3 py-2 rounded-xl border border-slate-300 font-semibold text-slate-900 focus:outline-hidden focus:ring-2 focus:ring-black bg-white text-xs"
              >
                {Object.values(FabricType).map((f) => (
                  <option key={f} value={f}>
                    {f}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block font-bold text-slate-700 mb-1">
                Técnica de Produção
              </label>
              <select
                value={technique}
                onChange={(e) => setTechnique(e.target.value as PrintTechnique)}
                className="w-full px-3 py-2 rounded-xl border border-slate-300 font-semibold text-slate-900 focus:outline-hidden focus:ring-2 focus:ring-black bg-white text-xs"
              >
                {Object.values(PrintTechnique).map((tech) => (
                  <option key={tech} value={tech}>
                    {tech}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Dica técnica da combinação tecido x técnica */}
          <div
            className={`p-2.5 rounded-lg border text-[11px] flex items-start gap-2 ${
              fabricAdvice.alertType === 'warning'
                ? 'bg-amber-50 border-amber-300 text-amber-900'
                : 'bg-slate-50 border-slate-200 text-slate-700'
            }`}
          >
            <Info className="w-3.5 h-3.5 shrink-0 mt-0.5" />
            <span>{fabricAdvice.message}</span>
          </div>

          {/* Preço Estimado */}
          <div className="p-3 rounded-xl bg-slate-50 border border-slate-200 flex items-center justify-between">
            <div>
              <span className="text-[10px] text-slate-500 font-bold block uppercase">Preço Base Sugerido</span>
              <span className="text-sm font-black text-slate-900">
                R$ {estimatedPrice.toFixed(2)} / peça
              </span>
            </div>
            <div className="text-right">
              <span className="text-[10px] text-slate-500 font-bold block uppercase">Orçamento Previsto</span>
              <span className="text-sm font-black text-emerald-600">
                R$ {estimatedTotal.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
              </span>
            </div>
          </div>

          <div>
            <label className="block font-bold text-slate-700 mb-1">
              Nível de Urgência
            </label>
            <div className="grid grid-cols-3 gap-2">
              {Object.values(Priority).map((p) => {
                const isSelected = priority === p;
                return (
                  <button
                    key={p}
                    type="button"
                    onClick={() => setPriority(p)}
                    className={`py-2 rounded-xl font-bold text-xs transition-all border ${
                      isSelected
                        ? p === Priority.SUPER_URGENTE
                          ? 'bg-red-600 text-white border-red-600 shadow-sm'
                          : p === Priority.URGENTE
                          ? 'bg-amber-500 text-white border-amber-500 shadow-sm'
                          : 'bg-black text-[#5DFF3F] border-black shadow-sm'
                        : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
                    }`}
                  >
                    {p}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="pt-2">
            <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 text-slate-600 text-[11px] leading-relaxed">
              <strong>Como o algoritmo calcula:</strong> Avalia a capacidade máxima de Corte, Serigrafia, Sublimação, Costura e Acabamento, direcionando a carga para os setores envolvidos na técnica selecionada.
            </div>
          </div>
        </div>

        {/* Coluna 2: Resultados da Simulação */}
        <div className="lg:col-span-7 space-y-4">
          {/* Card da Melhor Data Sugerida (Destaque Maior) */}
          {bestOption ? (
            <div className="bg-white p-6 rounded-2xl border-2 border-black shadow-lg relative overflow-hidden">
              <div className="flex items-center justify-between mb-3">
                <span className="px-3 py-1 rounded-full text-xs font-black bg-[#5DFF3F] text-black">
                  MELHOR DATA CALCULADA
                </span>
                <span
                  className={`text-xs font-extrabold px-2.5 py-1 rounded-full ${
                    bestOption.generatesDelay
                      ? 'bg-red-100 text-red-700'
                      : 'bg-emerald-100 text-emerald-800'
                  }`}
                >
                  {bestOption.generatesDelay ? 'Gera Atraso' : 'Dentro do Prazo'}
                </span>
              </div>

              <div className="my-3">
                <h4 className="text-3xl font-black text-slate-900 tracking-tight">
                  {bestOption.displayDate}
                </h4>
                <p className="text-xs text-slate-600 mt-1.5 font-medium leading-relaxed">
                  {bestOption.reason}
                </p>
              </div>

              {/* Indicadores do Dia Sugerido */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 my-4 pt-3 border-t border-slate-100 text-xs">
                <div className="p-2.5 rounded-lg bg-slate-50 border border-slate-200">
                  <span className="text-[10px] text-slate-500 font-bold block uppercase">Ocupação Atual</span>
                  <span className="text-base font-black text-slate-800">
                    {bestOption.currentDayOccupancyPercent}%
                  </span>
                </div>

                <div className="p-2.5 rounded-lg bg-slate-50 border border-slate-200">
                  <span className="text-[10px] text-slate-500 font-bold block uppercase">Ocupação Pós-Encaixe</span>
                  <span
                    className={`text-base font-black ${
                      bestOption.newDayOccupancyPercent > 100
                        ? 'text-red-600'
                        : bestOption.newDayOccupancyPercent >= 85
                        ? 'text-amber-600'
                        : 'text-emerald-600'
                    }`}
                  >
                    {bestOption.newDayOccupancyPercent}%
                  </span>
                </div>

                <div className="p-2.5 rounded-lg bg-slate-50 border border-slate-200">
                  <span className="text-[10px] text-slate-500 font-bold block uppercase">Impacto na Carga</span>
                  <span className="text-base font-black text-blue-600">
                    +{bestOption.impactPercent}%
                  </span>
                </div>

                <div className="p-2.5 rounded-lg bg-slate-50 border border-slate-200">
                  <span className="text-[10px] text-slate-500 font-bold block uppercase">Folga do Prazo</span>
                  <span
                    className={`text-base font-black ${
                      bestOption.daysBeforeDeadline < 0 ? 'text-red-600' : 'text-emerald-600'
                    }`}
                  >
                    {bestOption.daysBeforeDeadline} dia(s)
                  </span>
                </div>
              </div>

              {/* Botão de Ação: Converter em Pedido */}
              <button
                onClick={() =>
                  onConvertSimulationToOrder({
                    pieces,
                    deadline,
                    priority,
                    type,
                    fabric,
                    technique,
                    scheduledDate: bestOption.suggestedDate,
                  })
                }
                className="w-full py-3 rounded-xl bg-black hover:bg-neutral-800 text-[#5DFF3F] font-black text-xs flex items-center justify-center gap-2 transition-all shadow-md active:scale-98"
              >
                <span>Confirmar e Cadastrar Pedido com esta Data</span>
                <ArrowRight className="w-4 h-4 text-[#5DFF3F]" />
              </button>
            </div>
          ) : (
            <div className="bg-white p-8 rounded-2xl border border-slate-200 text-center text-slate-500">
              <AlertTriangle className="w-8 h-8 text-amber-500 mx-auto mb-2" />
              <p className="font-bold text-slate-800">Nenhum dia comportou este lote.</p>
            </div>
          )}

          {/* Segunda e Terceira Opções */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {secondOption && (
              <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-xs">
                <div className="flex items-center justify-between text-xs font-bold text-slate-500 mb-1">
                  <span>2ª Melhor Opção</span>
                  <span className="text-slate-800">{secondOption.newDayOccupancyPercent}% ocupado</span>
                </div>
                <p className="text-base font-black text-slate-900">{secondOption.displayDate}</p>
                <p className="text-[11px] text-slate-500 mt-1 truncate">{secondOption.reason}</p>
                <button
                  onClick={() =>
                    onConvertSimulationToOrder({
                      pieces,
                      deadline,
                      priority,
                      type,
                      fabric,
                      technique,
                      scheduledDate: secondOption.suggestedDate,
                    })
                  }
                  className="mt-3 w-full py-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-800 font-bold text-xs transition-colors"
                >
                  Usar 2ª Opção
                </button>
              </div>
            )}

            {thirdOption && (
              <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-xs">
                <div className="flex items-center justify-between text-xs font-bold text-slate-500 mb-1">
                  <span>3ª Melhor Opção</span>
                  <span className="text-slate-800">{thirdOption.newDayOccupancyPercent}% ocupado</span>
                </div>
                <p className="text-base font-black text-slate-900">{thirdOption.displayDate}</p>
                <p className="text-[11px] text-slate-500 mt-1 truncate">{thirdOption.reason}</p>
                <button
                  onClick={() =>
                    onConvertSimulationToOrder({
                      pieces,
                      deadline,
                      priority,
                      type,
                      fabric,
                      technique,
                      scheduledDate: thirdOption.suggestedDate,
                    })
                  }
                  className="mt-3 w-full py-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-800 font-bold text-xs transition-colors"
                >
                  Usar 3ª Opção
                </button>
              </div>
            )}
          </div>

          {/* Setores Afetados por este Tipo de Produto */}
          <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm">
            <h4 className="font-extrabold text-sm text-slate-900 mb-3 flex items-center justify-between">
              <span className="flex items-center gap-2">
                <Layers className="w-4 h-4 text-black" />
                <span>Carga Estimada nos Setores ({pieces} peças de {type})</span>
              </span>
              <span className="text-xs font-bold text-slate-500">
                {technique} • {fabric}
              </span>
            </h4>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 text-xs">
              {simulationResult.affectedSectors.map((sec) => (
                <div
                  key={sec.sectorName}
                  className="p-3 rounded-xl bg-slate-50 border border-slate-200"
                >
                  <span className="text-[10px] font-bold text-slate-500 block truncate">
                    {sec.sectorName}
                  </span>
                  <span className="text-sm font-black text-slate-900 mt-0.5 block">
                    {sec.estimatedLoadPieces} un
                  </span>
                  <span
                    className={`inline-block mt-1 text-[10px] font-bold px-1.5 py-0.5 rounded ${
                      sec.status === 'gargalo'
                        ? 'bg-red-100 text-red-700'
                        : sec.status === 'alerta'
                        ? 'bg-amber-100 text-amber-800'
                        : 'bg-emerald-100 text-emerald-800'
                    }`}
                  >
                    {sec.status === 'gargalo' ? 'Gargalo Crítico' : sec.status === 'alerta' ? 'Carga Alta' : 'Normal'}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
