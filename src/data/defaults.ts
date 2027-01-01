import {
  SectorCapacity,
  Employee,
  SectorKey,
  TimelineStage,
  TimelineStepRecord,
  PrintTechnique,
} from '../types.ts';

export const DEFAULT_SECTORS: SectorCapacity[] = [
  {
    id: 'sec-arte',
    key: 'ARTE',
    name: 'Arte / Criação',
    dailyCapacity: 4, // 4 pedidos por dia
    unit: 'pedidos',
    standardMinutesPerUnit: 90,
    activeEmployeesCount: 2,
    iconName: 'Palette',
  },
  {
    id: 'sec-corte',
    key: 'CORTE',
    name: 'Corte & Enfestamento',
    dailyCapacity: 700, // 700 peças por dia
    unit: 'peças',
    standardMinutesPerUnit: 0.6,
    activeEmployeesCount: 2,
    iconName: 'Scissors',
  },
  {
    id: 'sec-impressao',
    key: 'IMPRESSAO',
    name: 'Impressão Plotter (Papel)',
    dailyCapacity: 800,
    unit: 'peças',
    standardMinutesPerUnit: 0.6,
    activeEmployeesCount: 1,
    iconName: 'Printer',
  },
  {
    id: 'sec-sublimacao',
    key: 'SUBLIMACAO',
    name: 'Sublimação / Calandra',
    dailyCapacity: 600, // 600 peças por dia
    unit: 'peças',
    standardMinutesPerUnit: 0.8,
    activeEmployeesCount: 2,
    iconName: 'Flame',
  },
  {
    id: 'sec-serigrafia',
    key: 'SERIGRAFIA',
    name: 'Serigrafia / Silk-Screen',
    dailyCapacity: 500, // 500 peças por dia
    unit: 'peças',
    standardMinutesPerUnit: 1.0,
    activeEmployeesCount: 2,
    iconName: 'Layers',
  },
  {
    id: 'sec-costura',
    key: 'COSTURA',
    name: 'Costura / Montagem',
    dailyCapacity: 500, // 500 peças por dia
    unit: 'peças',
    standardMinutesPerUnit: 1.2,
    activeEmployeesCount: 4,
    iconName: 'Scissors',
  },
  {
    id: 'sec-acabamento',
    key: 'ACABAMENTO',
    name: 'Acabamento & Revisão',
    dailyCapacity: 450, // 450 peças por dia
    unit: 'peças',
    standardMinutesPerUnit: 1.0,
    activeEmployeesCount: 2,
    iconName: 'CheckCircle2',
  },
  {
    id: 'sec-separacao',
    key: 'SEPARACAO',
    name: 'Separação & Expedição',
    dailyCapacity: 750,
    unit: 'peças',
    standardMinutesPerUnit: 0.5,
    activeEmployeesCount: 1,
    iconName: 'PackageCheck',
  },
];

export const INITIAL_EMPLOYEES: Employee[] = [
  {
    id: 'emp-1',
    name: 'Carlos Mendes',
    sectorKey: 'ARTE',
    role: 'Designer Gráfico & Arte-Finalista',
    shift: 'Integral',
    active: true,
    dailyCapacityEstimated: 2,
  },
  {
    id: 'emp-2',
    name: 'Renata Albuquerque',
    sectorKey: 'ARTE',
    role: 'Arte-Finalista & Fechamento',
    shift: 'Integral',
    active: true,
    dailyCapacityEstimated: 2,
  },
  {
    id: 'emp-corte-1',
    name: 'Mateus Duarte',
    sectorKey: 'CORTE',
    role: 'Cortador & Operador de Enfestadeira',
    shift: 'Integral',
    active: true,
    dailyCapacityEstimated: 450,
  },
  {
    id: 'emp-corte-2',
    name: 'Fábio Silveira',
    sectorKey: 'CORTE',
    role: 'Auxiliar de Enfestamento & Molde',
    shift: 'Integral',
    active: true,
    dailyCapacityEstimated: 350,
  },
  {
    id: 'emp-3',
    name: 'Marcos Vinícius',
    sectorKey: 'IMPRESSAO',
    role: 'Operador de Impressão Digital',
    shift: 'Integral',
    active: true,
    dailyCapacityEstimated: 800,
  },
  {
    id: 'emp-4',
    name: 'Valéria Costa',
    sectorKey: 'SUBLIMACAO',
    role: 'Operadora de Prensa e Calandra',
    shift: 'Integral',
    active: true,
    dailyCapacityEstimated: 300,
  },
  {
    id: 'emp-5',
    name: 'José Ribeiro',
    sectorKey: 'SUBLIMACAO',
    role: 'Operador de Prensa Térmica',
    shift: 'Integral',
    active: true,
    dailyCapacityEstimated: 300,
  },
  {
    id: 'emp-serig-1',
    name: 'Diego Nogueira',
    sectorKey: 'SERIGRAFIA',
    role: 'Impressor Serigráfico / Silk-Screen Líder',
    shift: 'Integral',
    active: true,
    dailyCapacityEstimated: 300,
  },
  {
    id: 'emp-serig-2',
    name: 'Leandro Paz',
    sectorKey: 'SERIGRAFIA',
    role: 'Gravador de Matrizes & Puxador',
    shift: 'Integral',
    active: true,
    dailyCapacityEstimated: 250,
  },
  {
    id: 'emp-6',
    name: 'Luciana Ferreira',
    sectorKey: 'COSTURA',
    role: 'Costureira Líder (Overlock/Reta)',
    shift: 'Integral',
    active: true,
    dailyCapacityEstimated: 150,
  },
  {
    id: 'emp-7',
    name: 'Ana Paula Dias',
    sectorKey: 'COSTURA',
    role: 'Costureira (Galoneira/Pesponto)',
    shift: 'Integral',
    active: true,
    dailyCapacityEstimated: 130,
  },
  {
    id: 'emp-8',
    name: 'Marlene Silva',
    sectorKey: 'COSTURA',
    role: 'Costureira Montagem',
    shift: 'Integral',
    active: true,
    dailyCapacityEstimated: 120,
  },
  {
    id: 'emp-9',
    name: 'Rosana Lima',
    sectorKey: 'ACABAMENTO',
    role: 'Revisora de Qualidade & Limpeza',
    shift: 'Integral',
    active: true,
    dailyCapacityEstimated: 250,
  },
  {
    id: 'emp-10',
    name: 'Rodrigo Santos',
    sectorKey: 'SEPARACAO',
    role: 'Expedição e Embalagem',
    shift: 'Integral',
    active: true,
    dailyCapacityEstimated: 750,
  },
];

export function createDefaultTimeline(
  saleDate: string,
  promisedDeadline: string,
  defaultAssignee = 'Equipe DK',
  technique: PrintTechnique = PrintTechnique.SUBLIMACAO_TOTAL
): TimelineStepRecord[] {
  const steps: TimelineStepRecord[] = [
    {
      stage: TimelineStage.VENDA,
      label: '1. Venda Fechada',
      responsibleName: defaultAssignee || 'Comercial DK',
      date: saleDate,
      time: '09:00',
      timeSpentHours: 1.0,
      status: 'Concluído',
      notes: 'Pedido registrado e validado comercialmente.',
    },
    {
      stage: TimelineStage.ARTE,
      label: '2. Arte / Mockup',
      responsibleName: 'Carlos Mendes',
      date: saleDate,
      time: '11:00',
      timeSpentHours: 2.0,
      status: 'Em andamento',
      notes: 'Gabarito e adaptação de matrizes/mockup.',
    },
    {
      stage: TimelineStage.APROVACAO,
      label: '3. Aprovação do Cliente',
      responsibleName: 'Comercial DK',
      date: saleDate,
      time: '15:00',
      timeSpentHours: 0.5,
      status: 'Pendente',
      notes: 'Envio para validação de cores, arte e tamanhos.',
    },
  ];

  if (technique === PrintTechnique.SERIGRAFIA) {
    // Fluxo Serigrafia: Corte primeiro (ou serigrafia em peças cortadas)
    steps.push({
      stage: TimelineStage.CORTE,
      label: '4. Corte & Enfestamento',
      responsibleName: 'Mateus Duarte',
      date: '',
      time: '08:00',
      timeSpentHours: 0,
      status: 'Pendente',
      notes: 'Enfestamento e corte dos painéis.',
    });
    steps.push({
      stage: TimelineStage.SERIGRAFIA,
      label: '5. Serigrafia / Silk-Screen',
      responsibleName: 'Diego Nogueira',
      date: '',
      time: '10:00',
      timeSpentHours: 0,
      status: 'Pendente',
      notes: 'Gravação de telas e estampa serigráfica.',
    });
  } else if (technique === PrintTechnique.SUBLIMACAO_TOTAL) {
    // Fluxo Sublimação Total: Impressão Plotter -> Sublimação -> Corte
    steps.push({
      stage: TimelineStage.IMPRESSAO,
      label: '4. Impressão Plotter',
      responsibleName: 'Marcos Vinícius',
      date: '',
      time: '08:00',
      timeSpentHours: 0,
      status: 'Pendente',
      notes: 'Impressão em papel sublimático.',
    });
    steps.push({
      stage: TimelineStage.SUBLIMACAO,
      label: '5. Sublimação / Calandra',
      responsibleName: 'Valéria Costa',
      date: '',
      time: '10:00',
      timeSpentHours: 0,
      status: 'Pendente',
      notes: 'Transferência térmica para o tecido.',
    });
    steps.push({
      stage: TimelineStage.CORTE,
      label: '6. Corte & Refile',
      responsibleName: 'Mateus Duarte',
      date: '',
      time: '13:00',
      timeSpentHours: 0,
      status: 'Pendente',
      notes: 'Corte das partes sublimadas.',
    });
  } else {
    // Mista ou Outra
    steps.push({
      stage: TimelineStage.CORTE,
      label: '4. Corte dos Tecidos',
      responsibleName: 'Mateus Duarte',
      date: '',
      time: '08:00',
      timeSpentHours: 0,
      status: 'Pendente',
    });
    steps.push({
      stage: TimelineStage.SERIGRAFIA,
      label: '5. Estamparia / Personalização',
      responsibleName: 'Diego Nogueira',
      date: '',
      time: '10:00',
      timeSpentHours: 0,
      status: 'Pendente',
    });
  }

  // Finais: Costura -> Acabamento -> Separação & Entrega
  steps.push({
    stage: TimelineStage.COSTURA,
    label: `${steps.length + 1}. Costura & Montagem`,
    responsibleName: 'Luciana Ferreira',
    date: '',
    time: '13:00',
    timeSpentHours: 0,
    status: 'Pendente',
  });
  steps.push({
    stage: TimelineStage.ACABAMENTO,
    label: `${steps.length + 1}. Acabamento & Passadoria`,
    responsibleName: 'Rosana Lima',
    date: '',
    time: '16:00',
    timeSpentHours: 0,
    status: 'Pendente',
  });
  steps.push({
    stage: TimelineStage.ENTREGA,
    label: `${steps.length + 1}. Separação & Expedição`,
    responsibleName: 'Rodrigo Santos',
    date: promisedDeadline,
    time: '17:00',
    timeSpentHours: 0,
    status: 'Pendente',
  });

  return steps;
}
