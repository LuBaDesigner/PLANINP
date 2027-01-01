/**
 * Planejamento Inteligente de Produção DK
 * Tipos e Modelos de Dados
 */

export enum ItemType {
  CAMISA_BASICA = 'Camisa Básica (Gola Redonda)',
  CAMISA_GOLA_V = 'Camisa Gola V',
  CAMISA_POLO = 'Camisa Polo',
  CAMISA_MANGA_LONGA = 'Camisa Manga Longa',
  CAMISA_REGATA = 'Camiseta Regata',
  CAMISA_ESPORTIVA = 'Camisa Esportiva / Time',
  CAMISA_UV = 'Camisa com Proteção UV',
  UNIFORME_EMPRESARIAL = 'Uniforme Profissional / Corporativo',
  OUTRO = 'Outro Modelo de Camisa',
}

export enum FabricType {
  DRY_FIT = 'Dry Fit (Poliéster Esportivo)',
  DRY_COLMEIA = 'Dry Fit Colmeia / Microfibra',
  ALGODAO_30_1_PENTEADO = 'Algodão 100% Fio 30.1 Penteado',
  ALGODAO_30_1_CARDADO = 'Algodão 100% Fio 30.1 Cardado',
  MALHA_PV = 'Malha PV / Fria (Poliéster + Viscose)',
  PIQUET = 'Malha Piquet (Polo PA / Algodão)',
  MALHA_UV = 'Malha UV 50+ (Proteção Solar)',
  HELANCA = 'Helanca / Cacharrel',
  OUTRO = 'Outro Tecido Especial',
}

export enum PrintTechnique {
  SUBLIMACAO_TOTAL = 'Sublimação Total',
  SERIGRAFIA = 'Serigrafia (Silk-Screen)',
  SUBLIMACAO_LOCALIZADA = 'Sublimação Localizada',
  MISTA = 'Mista (Sublimação + Serigrafia)',
  LISA_SEM_ESTAMPA = 'Lisa / Sem Estampa (Aplicação de DTF)',
}

export enum Priority {
  NORMAL = 'Normal',
  URGENTE = 'Urgente',
  SUPER_URGENTE = 'Super urgente',
}

export enum OrderStatus {
  AGUARDANDO = 'Aguardando',
  ARTE = 'Arte',
  APROVACAO = 'Aprovação',
  CORTE = 'Corte',
  PRODUCAO = 'Produção',
  SERIGRAFIA = 'Serigrafia',
  SUBLIMACAO = 'Sublimação',
  COSTURA = 'Costura',
  ACABAMENTO = 'Acabamento',
  SEPARACAO = 'Separação',
  ENTREGA = 'Entrega',
  CONCLUIDO = 'Concluído',
}

export enum TimelineStage {
  VENDA = 'Venda',
  ARTE = 'Arte',
  APROVACAO = 'Aprovação',
  CORTE = 'Corte',
  IMPRESSAO = 'Impressão',
  SUBLIMACAO = 'Sublimação',
  SERIGRAFIA = 'Serigrafia',
  COSTURA = 'Costura',
  ACABAMENTO = 'Acabamento',
  ENTREGA = 'Entrega',
}

export type SectorKey =
  | 'ARTE'
  | 'CORTE'
  | 'IMPRESSAO'
  | 'SUBLIMACAO'
  | 'SERIGRAFIA'
  | 'COSTURA'
  | 'ACABAMENTO'
  | 'SEPARACAO';

export interface SectorCapacity {
  id: string;
  key: SectorKey;
  name: string;
  dailyCapacity: number;
  unit: 'pedidos' | 'peças';
  standardMinutesPerUnit: number;
  activeEmployeesCount: number;
  iconName: string;
}

export interface Employee {
  id: string;
  name: string;
  sectorKey: SectorKey;
  role: string;
  shift: 'Matutino' | 'Vespertino' | 'Integral';
  active: boolean;
  dailyCapacityEstimated: number; // peças ou pedidos
}

export interface TimelineStepRecord {
  stage: TimelineStage;
  label: string;
  responsibleName: string;
  date: string; // YYYY-MM-DD
  time: string; // HH:mm
  timeSpentHours: number; // horas gastas
  status: 'Pendente' | 'Em andamento' | 'Concluído';
  notes?: string;
}

export interface ClientRecord {
  id: number;
  name: string;
  tradeName?: string | null;
  document?: string | null;
  phone: string;
  email?: string | null;
  city?: string | null;
  notes?: string | null;
  totalOrdersCount: number;
  totalSpent: number;
  createdAt?: string;
}

export interface ProductRecord {
  id: number;
  name: string;
  itemType: string;
  defaultFabric: string;
  defaultTechnique: string;
  basePrice: number;
  productionMinutesPerUnit: number;
  description?: string | null;
  active: boolean;
}

export interface OrderStageRecord {
  id: number;
  orderId: number;
  stageKey: string;
  stageName: string;
  sequence: number;
  isCompleted: boolean;
  completedAt?: string | null;
  completedBy?: string | null;
  notes?: string | null;
}

export interface UserProfile {
  uid: string;
  email: string;
  displayName?: string | null;
  photoUrl?: string | null;
  role?: string;
}

export interface OrderAttachment {
  name: string;
  sizeKb: number;
  uploadedAt: string;
}

export interface ProductionOrder {
  id: string;
  orderNumber: string;
  clientId?: number | null;
  client: string;
  phone: string;
  seller: string;
  saleDate: string; // YYYY-MM-DD
  promisedDeadline: string; // YYYY-MM-DD
  limitDeadline: string; // YYYY-MM-DD
  quantityPieces: number;
  type: ItemType;
  fabric: FabricType; // Tipo de Tecido
  technique: PrintTechnique; // Técnica (Serigrafia, Sublimação Total, etc.)
  unitPrice: number; // Preço unitário da peça em R$
  totalValue: number; // Valor total do pedido em R$
  priority: Priority;
  status: OrderStatus;
  currentStage?: string;
  isPaid?: boolean;
  gridSizes?: Record<string, number> | string;
  notes: string;
  responsiblePerson?: string;
  attachments?: OrderAttachment[];
  timeline?: TimelineStepRecord[];
  stages?: OrderStageRecord[];
  scheduledDate: string; // YYYY-MM-DD (dia de produção planejado)
  createdAt?: string;
  updatedAt?: string;
}

export type OccupancyLevel = 'low' | 'medium' | 'high' | 'critical';

export interface DaySectorOccupancy {
  sectorKey: SectorKey;
  sectorName: string;
  used: number;
  capacity: number;
  unit: 'pedidos' | 'peças';
  percentage: number;
  isOverloaded: boolean;
}

export interface DayOccupancy {
  date: string; // YYYY-MM-DD
  displayDate: string;
  dayOfWeek: string;
  isWeekend: boolean;
  totalOrders: number;
  totalPieces: number;
  clientNames: string[];
  orders: ProductionOrder[];
  sectors: Record<SectorKey, DaySectorOccupancy>;
  overallPercentage: number;
  occupancyLevel: OccupancyLevel;
  estimatedHours: number;
  requiredEmployees: number;
  isOverloaded: boolean;
  bottlenecks: string[];
}

export interface SlotSuggestion {
  suggestedDate: string; // YYYY-MM-DD
  displayDate: string;
  rank: 1 | 2 | 3;
  score: number;
  reason: string;
  remainingCapacityPieces: number;
  currentDayOccupancyPercent: number;
  newDayOccupancyPercent: number;
  impactPercent: number;
  generatesDelay: boolean;
  daysBeforeDeadline: number;
  bottleneckWarning?: string;
}

export interface SimulationInput {
  quantityPieces: number;
  promisedDeadline: string;
  priority: Priority;
  type: ItemType;
  fabric?: FabricType;
  technique?: PrintTechnique;
}

export interface SimulationResult {
  suggestions: SlotSuggestion[];
  hasFeasibleDate: boolean;
  affectedSectors: { sectorName: string; estimatedLoadPieces: number; status: 'ok' | 'alerta' | 'gargalo' }[];
  generalAlert?: string;
}

export interface AppNotification {
  id: string;
  type: 'delay' | 'expiring_today' | 'expiring_tomorrow' | 'occupancy_90' | 'overloaded_day' | 'overloaded_sector' | 'overloaded_employee';
  title: string;
  message: string;
  severity: 'danger' | 'warning' | 'info';
  timestamp: string;
  dateKey?: string;
  orderId?: string;
}
