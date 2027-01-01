import {
  ProductionOrder,
  SectorCapacity,
  Employee,
  DayOccupancy,
  SectorKey,
  DaySectorOccupancy,
  OccupancyLevel,
  SlotSuggestion,
  SimulationInput,
  SimulationResult,
  ItemType,
  FabricType,
  PrintTechnique,
  Priority,
  OrderStatus,
} from '../types.ts';
import {
  generate60DaysWindow,
  getDayOfWeekName,
  isWeekend,
  diffDays,
  formatBrazilianDate,
  formatShortDate,
} from './dateUtils.ts';

/**
 * Tabela de Preço Base sugerido por tipo de tecido e modelo de camisa
 * O usuário pode alterar livremente no formulário, mas o sistema já calcula inteligentemente.
 */
export function getEstimatedPiecePrice(
  type: ItemType,
  fabric: FabricType = FabricType.DRY_FIT,
  technique: PrintTechnique = PrintTechnique.SUBLIMACAO_TOTAL
): number {
  let basePrice = 38;

  // Influência do Tecido no Valor
  switch (fabric) {
    case FabricType.DRY_FIT:
      basePrice = 39;
      break;
    case FabricType.DRY_COLMEIA:
      basePrice = 44;
      break;
    case FabricType.ALGODAO_30_1_PENTEADO:
      basePrice = 43;
      break;
    case FabricType.ALGODAO_30_1_CARDADO:
      basePrice = 36;
      break;
    case FabricType.MALHA_PV:
      basePrice = 38;
      break;
    case FabricType.PIQUET:
      basePrice = 52;
      break;
    case FabricType.MALHA_UV:
      basePrice = 48;
      break;
    case FabricType.HELANCA:
      basePrice = 34;
      break;
    case FabricType.OUTRO:
    default:
      basePrice = 40;
      break;
  }

  // Influência do Modelo da Camisa
  switch (type) {
    case ItemType.CAMISA_POLO:
      basePrice += 14;
      break;
    case ItemType.CAMISA_MANGA_LONGA:
      basePrice += 9;
      break;
    case ItemType.CAMISA_UV:
      basePrice += 6;
      break;
    case ItemType.UNIFORME_EMPRESARIAL:
      basePrice += 10;
      break;
    case ItemType.CAMISA_ESPORTIVA:
      basePrice += 4;
      break;
    case ItemType.CAMISA_REGATA:
      basePrice -= 4;
      break;
    case ItemType.CAMISA_GOLA_V:
      basePrice += 2;
      break;
    case ItemType.CAMISA_BASICA:
    default:
      break;
  }

  // Influência da Técnica de Estamparia
  switch (technique) {
    case PrintTechnique.SUBLIMACAO_TOTAL:
      basePrice += 5;
      break;
    case PrintTechnique.MISTA:
      basePrice += 7;
      break;
    case PrintTechnique.SERIGRAFIA:
      basePrice += 2;
      break;
    case PrintTechnique.SUBLIMACAO_LOCALIZADA:
      basePrice += 1;
      break;
    case PrintTechnique.LISA_SEM_ESTAMPA:
      basePrice -= 3;
      break;
  }

  return Math.max(25, basePrice);
}

/**
 * Recomendações técnicas e compatibilidade entre tecido e estamparia
 */
export function getFabricTechniqueAdvice(
  fabric: FabricType,
  technique: PrintTechnique
): { compatible: boolean; alertType: 'success' | 'warning' | 'info'; message: string } {
  const isCotton =
    fabric === FabricType.ALGODAO_30_1_PENTEADO || fabric === FabricType.ALGODAO_30_1_CARDADO;
  const isPolyester =
    fabric === FabricType.DRY_FIT ||
    fabric === FabricType.DRY_COLMEIA ||
    fabric === FabricType.MALHA_UV ||
    fabric === FabricType.HELANCA;

  if (isCotton && technique === PrintTechnique.SUBLIMACAO_TOTAL) {
    return {
      compatible: false,
      alertType: 'warning',
      message:
        'Atenção técnica: Tecido 100% Algodão não aceita sublimação direta tradicional. O processo padrão recomendado para algodão é a Serigrafia / Silk-Screen.',
    };
  }

  if (isCotton && technique === PrintTechnique.SERIGRAFIA) {
    return {
      compatible: true,
      alertType: 'success',
      message:
        'Excelente combinação! Algodão com Serigrafia / Silk-Screen proporciona toque macio, alta definição e durabilidade máxima das cores.',
    };
  }

  if (isPolyester && technique === PrintTechnique.SUBLIMACAO_TOTAL) {
    return {
      compatible: true,
      alertType: 'success',
      message:
        'Combinação perfeita! Tecidos com base de poliéster atingem brilho fotográfico e fidelidade total na Sublimação Térmica.',
    };
  }

  if (fabric === FabricType.PIQUET && technique === PrintTechnique.SUBLIMACAO_TOTAL) {
    return {
      compatible: false,
      alertType: 'warning',
      message:
        'Malha Piquet tradicional (PA ou Algodão) é idealmente personalizada com Serigrafia ou Aplicação de DTF, pois a textura colmeia reduz nitidez em sublimação total.',
    };
  }

  return {
    compatible: true,
    alertType: 'info',
    message: 'Combinação viável operacionalmente. Lembre-se de validar o arquivo com a equipe de Arte.',
  };
}

/**
 * Retorna os multiplicadores de setor baseados no modelo da camisa, técnica e tecido
 */
export function getSectorMultipliers(
  type: ItemType,
  technique: PrintTechnique = PrintTechnique.SUBLIMACAO_TOTAL,
  fabric?: FabricType
): Record<SectorKey, number> {
  // Base dos fatores de corte e costura pelo modelo da camisa
  let corteFactor = 1.0;
  let costuraFactor = 1.0;
  let acabamentoFactor = 1.0;

  switch (type) {
    case ItemType.CAMISA_POLO:
      corteFactor = 1.2;
      costuraFactor = 1.35; // Peitilho, gola e aberturas
      acabamentoFactor = 1.2;
      break;
    case ItemType.CAMISA_MANGA_LONGA:
      corteFactor = 1.2;
      costuraFactor = 1.25;
      acabamentoFactor = 1.15;
      break;
    case ItemType.CAMISA_REGATA:
      corteFactor = 0.9;
      costuraFactor = 0.85;
      acabamentoFactor = 0.9;
      break;
    case ItemType.CAMISA_ESPORTIVA:
      corteFactor = 1.05;
      costuraFactor = 1.1;
      acabamentoFactor = 1.0;
      break;
    case ItemType.CAMISA_UV:
      corteFactor = 1.1;
      costuraFactor = 1.15;
      acabamentoFactor = 1.05;
      break;
    case ItemType.UNIFORME_EMPRESARIAL:
      corteFactor = 1.2;
      costuraFactor = 1.3;
      acabamentoFactor = 1.2;
      break;
    case ItemType.CAMISA_GOLA_V:
      corteFactor = 1.0;
      costuraFactor = 1.05;
      acabamentoFactor = 1.0;
      break;
    case ItemType.CAMISA_BASICA:
    case ItemType.OUTRO:
    default:
      corteFactor = 1.0;
      costuraFactor = 1.0;
      acabamentoFactor = 1.0;
      break;
  }

  // Fatores de estamparia conforme a técnica
  let impressaoFactor = 0;
  let sublimacaoFactor = 0;
  let serigrafiaFactor = 0;

  switch (technique) {
    case PrintTechnique.SERIGRAFIA:
      impressaoFactor = 0; // Não usa plotter sublimática
      sublimacaoFactor = 0; // Não usa prensa calandra
      serigrafiaFactor = 1.0; // 100% passa pela Serigrafia
      break;

    case PrintTechnique.SUBLIMACAO_TOTAL:
      impressaoFactor = type === ItemType.CAMISA_MANGA_LONGA ? 1.25 : 1.0;
      sublimacaoFactor = type === ItemType.CAMISA_MANGA_LONGA ? 1.25 : 1.0;
      serigrafiaFactor = 0; // Não usa serigrafia
      break;

    case PrintTechnique.SUBLIMACAO_LOCALIZADA:
      impressaoFactor = 0.4;
      sublimacaoFactor = 0.4;
      serigrafiaFactor = 0;
      break;

    case PrintTechnique.MISTA:
      impressaoFactor = 0.6;
      sublimacaoFactor = 0.6;
      serigrafiaFactor = 0.8;
      break;

    case PrintTechnique.LISA_SEM_ESTAMPA:
      impressaoFactor = 0; // Não consome plotter sublimática
      sublimacaoFactor = 0.25; // Prensa térmica para termotransferência do filme DTF
      serigrafiaFactor = 0; // Não grava telas de serigrafia
      break;

    default:
      impressaoFactor = 1.0;
      sublimacaoFactor = 1.0;
      serigrafiaFactor = 0;
      break;
  }

  return {
    ARTE: 1.0,
    CORTE: corteFactor,
    IMPRESSAO: impressaoFactor,
    SUBLIMACAO: sublimacaoFactor,
    SERIGRAFIA: serigrafiaFactor,
    COSTURA: costuraFactor,
    ACABAMENTO: acabamentoFactor,
    SEPARACAO: 1.0,
  };
}

/**
 * Calcula a ocupação completa para os próximos 60 dias
 */
export function calculate60DaysOccupancy(
  startDateStr: string,
  orders: ProductionOrder[],
  sectors: SectorCapacity[],
  employees: Employee[]
): DayOccupancy[] {
  const daysList = generate60DaysWindow(startDateStr);
  const sectorsMap = new Map(sectors.map((s) => [s.key, s]));

  return daysList.map((dateStr) => {
    const dayOrders = orders.filter((o) => {
      // Ignora pedidos concluídos no cálculo de carga futura
      if (o.status === OrderStatus.CONCLUIDO) return false;
      return o.scheduledDate === dateStr;
    });

    const totalOrders = dayOrders.length;
    const totalPieces = dayOrders.reduce((sum, o) => sum + o.quantityPieces, 0);
    const clientNames = Array.from(new Set(dayOrders.map((o) => o.client)));

    // Setores
    const daySectors: Record<SectorKey, DaySectorOccupancy> = {} as any;
    let maxSectorPercentage = 0;
    let bottleneckSectorName = '';
    const bottlenecks: string[] = [];

    const activeSectorKeys: SectorKey[] = [
      'ARTE',
      'CORTE',
      'IMPRESSAO',
      'SUBLIMACAO',
      'SERIGRAFIA',
      'COSTURA',
      'ACABAMENTO',
      'SEPARACAO',
    ];

    activeSectorKeys.forEach((key) => {
      const sectorConfig = sectorsMap.get(key) || {
        key,
        name: key,
        dailyCapacity: 500,
        unit: 'peças' as const,
        standardMinutesPerUnit: 1,
        activeEmployeesCount: 2,
        id: `sec-${key}`,
        iconName: 'Tool',
      };

      let used = 0;
      if (sectorConfig.unit === 'pedidos') {
        // Arte conta pedidos
        used = totalOrders;
      } else {
        // Demais setores contam peças ponderadas por modelo, técnica e tecido
        used = dayOrders.reduce((acc, order) => {
          const mult = getSectorMultipliers(order.type, order.technique, order.fabric)[key] || 0;
          return acc + Math.round(order.quantityPieces * mult);
        }, 0);
      }

      // Se for fim de semana (domingo), a capacidade pode ser 0 ou reduzida
      const isSun = new Date(dateStr + 'T00:00:00').getDay() === 0;
      const isSat = new Date(dateStr + 'T00:00:00').getDay() === 6;
      let effectiveCapacity = sectorConfig.dailyCapacity;
      if (isSun) {
        effectiveCapacity = 0; // Domingo fábrica parada
      } else if (isSat) {
        effectiveCapacity = Math.round(effectiveCapacity * 0.5); // Meio período sábado
      }

      const percentage = effectiveCapacity > 0 ? Math.round((used / effectiveCapacity) * 100) : (used > 0 ? 100 : 0);
      const isOverloaded = effectiveCapacity > 0 ? percentage > 100 : used > 0;

      if (percentage > maxSectorPercentage) {
        maxSectorPercentage = percentage;
        bottleneckSectorName = sectorConfig.name;
      }

      if (percentage >= 90) {
        bottlenecks.push(`${sectorConfig.name} (${percentage}%)`);
      }

      daySectors[key] = {
        sectorKey: key,
        sectorName: sectorConfig.name,
        used,
        capacity: effectiveCapacity,
        unit: sectorConfig.unit,
        percentage,
        isOverloaded,
      };
    });

    // Carga horária total prevista (em horas)
    const estimatedMinutes = activeSectorKeys.reduce((acc, key) => {
      const sec = sectorsMap.get(key);
      const used = daySectors[key]?.used || 0;
      const timePerUnit = sec?.standardMinutesPerUnit || 1;
      return acc + used * timePerUnit;
    }, 0);
    const estimatedHours = Math.round((estimatedMinutes / 60) * 10) / 10;

    // Funcionários necessários: assumindo jornada de 8h
    const requiredEmployees = Math.ceil(estimatedHours / 8) || (totalPieces > 0 ? 1 : 0);

    // Ocupação do dia
    let occupancyLevel: OccupancyLevel = 'low';
    if (maxSectorPercentage >= 90) {
      occupancyLevel = 'critical';
    } else if (maxSectorPercentage >= 75) {
      occupancyLevel = 'high';
    } else if (maxSectorPercentage >= 50) {
      occupancyLevel = 'medium';
    } else {
      occupancyLevel = 'low';
    }

    const isSun = new Date(dateStr + 'T00:00:00').getDay() === 0;
    const isOverloaded = maxSectorPercentage > 100 || (isSun && dayOrders.length > 0);

    return {
      date: dateStr,
      displayDate: formatBrazilianDate(dateStr),
      dayOfWeek: getDayOfWeekName(dateStr),
      isWeekend: isWeekend(dateStr),
      totalOrders,
      totalPieces,
      clientNames,
      orders: dayOrders,
      sectors: daySectors,
      overallPercentage: maxSectorPercentage,
      occupancyLevel,
      estimatedHours,
      requiredEmployees,
      isOverloaded,
      bottlenecks,
    };
  });
}

/**
 * Algoritmo de Sugestão Automática de Data e Simulação de Encaixe
 */
export function findBestProductionSlots(
  input: SimulationInput,
  currentOccupancy: DayOccupancy[],
  sectors: SectorCapacity[],
  currentDateStr: string
): SlotSuggestion[] {
  const { quantityPieces, promisedDeadline, priority, type, technique, fabric } = input;
  const multipliers = getSectorMultipliers(type, technique, fabric);

  // Considera dias a partir de hoje até os 60 dias
  // Filtra dias válidos (de preferência úteis e com capacidade)
  const candidateDays: {
    date: string;
    dayData: DayOccupancy;
    newOverallPercent: number;
    headroom: number;
    score: number;
    generatesDelay: boolean;
    reason: string;
    bottleneckWarning?: string;
    daysBeforeDeadline: number;
  }[] = [];

  for (const day of currentOccupancy) {
    const daysFromToday = diffDays(day.date, currentDateStr);
    if (daysFromToday < 0) continue; // Não agenda no passado

    // Ignora domingo por padrão
    const isSun = new Date(day.date + 'T00:00:00').getDay() === 0;
    if (isSun) continue;

    const daysBeforeDeadline = diffDays(promisedDeadline, day.date);
    const generatesDelay = daysBeforeDeadline < 0;

    // Calcula impacto em cada setor
    let simulatedMaxPercent = 0;
    let criticalSector = '';
    let hasOverload = false;

    for (const key of Object.keys(day.sectors) as SectorKey[]) {
      const sec = day.sectors[key];
      const additional = sec.unit === 'pedidos' ? 1 : Math.round(quantityPieces * (multipliers[key] || 0));
      const simulatedUsed = sec.used + additional;
      const simulatedPercent = sec.capacity > 0 ? Math.round((simulatedUsed / sec.capacity) * 100) : (simulatedUsed > 0 ? 100 : 0);

      if (simulatedPercent > 100) {
        hasOverload = true;
      }
      if (simulatedPercent > simulatedMaxPercent) {
        simulatedMaxPercent = simulatedPercent;
        criticalSector = sec.sectorName;
      }
    }

    // Se a urgência for SUPER_URGENTE, permite dias mais próximos mesmo com ocupação mais alta
    // Mas prioriza dias que NÃO estouram 100%
    let score = 1000;

    // Penalidade por sobrecarga
    if (hasOverload) {
      score -= 5000;
    }

    // Penalidade severa se gerar atraso em relação ao prazo do cliente
    if (generatesDelay) {
      score -= 10000 + Math.abs(daysBeforeDeadline) * 1000;
    } else {
      // Bônus se tiver margem de segurança antes do prazo (2 a 5 dias de folga é ideal)
      if (daysBeforeDeadline >= 2 && daysBeforeDeadline <= 6) {
        score += 300;
      } else if (daysBeforeDeadline >= 1) {
        score += 150;
      }
    }

    // Bônus para dias mais livres (quanto menor a ocupação resultante, melhor o balanceamento)
    score += (100 - simulatedMaxPercent) * 10;

    // Prioridade urgente valoriza datas mais imediatas
    if (priority === Priority.SUPER_URGENTE) {
      score += Math.max(0, 30 - daysFromToday) * 25;
    } else if (priority === Priority.URGENTE) {
      score += Math.max(0, 30 - daysFromToday) * 10;
    }

    let reason = '';
    let bottleneckWarning = undefined;

    if (hasOverload) {
      reason = `Alerta: Encaixe atinge ${simulatedMaxPercent}% em ${criticalSector} (sobrecarga).`;
      bottleneckWarning = `Gargalo crítico em ${criticalSector}.`;
    } else if (generatesDelay) {
      reason = `Atrasará a entrega em ${Math.abs(daysBeforeDeadline)} dia(s) após o prazo prometido.`;
    } else if (simulatedMaxPercent <= 50) {
      reason = `Excelente capacidade livre (${100 - simulatedMaxPercent}% restante), garantindo entrega sem risco ${daysBeforeDeadline} dias antes do prazo.`;
    } else if (simulatedMaxPercent <= 75) {
      reason = `Ocupação moderada (${simulatedMaxPercent}% previsto), equilibrando a linha de produção sem gargalos.`;
    } else {
      reason = `Dia com alta ocupação (${simulatedMaxPercent}%), mas ainda dentro do teto seguro de ${criticalSector}.`;
    }

    candidateDays.push({
      date: day.date,
      dayData: day,
      newOverallPercent: simulatedMaxPercent,
      headroom: Math.max(0, 100 - simulatedMaxPercent),
      score,
      generatesDelay,
      reason,
      bottleneckWarning,
      daysBeforeDeadline,
    });
  }

  // Ordena por maior pontuação
  candidateDays.sort((a, b) => b.score - a.score);

  // Pega top 3
  const top3 = candidateDays.slice(0, 3);

  return top3.map((cand, idx) => {
    const rank = (idx + 1) as 1 | 2 | 3;
    const impactPercent = cand.newOverallPercent - cand.dayData.overallPercentage;
    const currentDayPieces = cand.dayData.totalPieces;
    const maxPiecesRef = 600; // referência média da fábrica

    return {
      suggestedDate: cand.date,
      displayDate: formatBrazilianDate(cand.date),
      rank,
      score: cand.score,
      reason: cand.reason,
      remainingCapacityPieces: Math.max(0, maxPiecesRef - (currentDayPieces + quantityPieces)),
      currentDayOccupancyPercent: cand.dayData.overallPercentage,
      newDayOccupancyPercent: cand.newOverallPercent,
      impactPercent: Math.max(0, impactPercent),
      generatesDelay: cand.generatesDelay,
      daysBeforeDeadline: cand.daysBeforeDeadline,
      bottleneckWarning: cand.bottleneckWarning,
    };
  });
}

/**
 * Executa a simulação completa para o componente Simulador
 */
export function runProductionSimulation(
  input: SimulationInput,
  currentOccupancy: DayOccupancy[],
  sectors: SectorCapacity[],
  currentDateStr: string
): SimulationResult {
  const suggestions = findBestProductionSlots(input, currentOccupancy, sectors, currentDateStr);
  const multipliers = getSectorMultipliers(input.type, input.technique, input.fabric);

  const affectedSectors = sectors.map((sec) => {
    const mult = multipliers[sec.key] || 0;
    const load = sec.unit === 'pedidos' ? 1 : Math.round(input.quantityPieces * mult);
    let status: 'ok' | 'alerta' | 'gargalo' = 'ok';
    if (sec.unit === 'pedidos') {
      if (load > sec.dailyCapacity) status = 'gargalo';
    } else {
      const pct = sec.dailyCapacity > 0 ? Math.round((load / sec.dailyCapacity) * 100) : (load > 0 ? 100 : 0);
      if (pct > 90) status = 'gargalo';
      else if (pct > 60) status = 'alerta';
    }
    return {
      sectorName: sec.name,
      estimatedLoadPieces: load,
      status,
    };
  });

  const bestSlot = suggestions[0];
  const hasFeasibleDate = Boolean(bestSlot && !bestSlot.generatesDelay && bestSlot.newDayOccupancyPercent <= 100);

  let generalAlert: string | undefined = undefined;
  if (!suggestions.length || !hasFeasibleDate) {
    generalAlert = 'Atenção: Nenhum dia nos próximos 60 dias comporta este lote sem ultrapassar a capacidade operacional ou o prazo prometido! Considere antecipar a produção ou alocar horas extras.';
  }

  return {
    suggestions,
    hasFeasibleDate,
    affectedSectors,
    generalAlert,
  };
}
