import {
  ProductionOrder,
  SectorCapacity,
  Employee,
  Priority,
  ItemType,
  FabricType,
  PrintTechnique,
  OrderStatus,
} from '../types.ts';
import { DEFAULT_SECTORS, INITIAL_EMPLOYEES, createDefaultTimeline } from './defaults.ts';
import { addDays, getTodayStr } from '../utils/dateUtils.ts';

const STORAGE_KEYS = {
  ORDERS: 'dk_producao_orders_v1',
  SECTORS: 'dk_producao_sectors_v1',
  EMPLOYEES: 'dk_producao_employees_v1',
  SYSTEM_DATE: 'dk_producao_system_date_v1',
};

export function loadStoredOrders(): ProductionOrder[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.ORDERS);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];

    let hasMigration = false;
    const migrated = parsed.map((order: any) => {
      if (order.technique && typeof order.technique === 'string' && order.technique.includes('Bordado')) {
        hasMigration = true;
        return {
          ...order,
          technique: PrintTechnique.LISA_SEM_ESTAMPA,
        };
      }
      return order;
    });

    if (hasMigration) {
      saveStoredOrders(migrated);
    }

    return migrated;
  } catch (e) {
    console.error('Falha ao carregar pedidos do armazenamento local:', e);
    return [];
  }
}

export function saveStoredOrders(orders: ProductionOrder[]): void {
  try {
    localStorage.setItem(STORAGE_KEYS.ORDERS, JSON.stringify(orders));
  } catch (e) {
    console.error('Falha ao salvar pedidos no armazenamento local:', e);
  }
}

export function loadStoredSectors(): SectorCapacity[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.SECTORS);
    if (!raw) return DEFAULT_SECTORS;
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed) || parsed.length === 0) return DEFAULT_SECTORS;

    // Mesclagem inteligente: garante que novos setores (ex: CORTE, SERIGRAFIA) sejam adicionados
    const existingKeys = new Set(parsed.map((s: SectorCapacity) => s.key));
    const missing = DEFAULT_SECTORS.filter((s) => !existingKeys.has(s.key));
    if (missing.length > 0) {
      const merged = [...parsed, ...missing];
      saveStoredSectors(merged);
      return merged;
    }
    return parsed;
  } catch (e) {
    return DEFAULT_SECTORS;
  }
}

export function saveStoredSectors(sectors: SectorCapacity[]): void {
  try {
    localStorage.setItem(STORAGE_KEYS.SECTORS, JSON.stringify(sectors));
  } catch (e) {
    console.error('Falha ao salvar setores:', e);
  }
}

export function loadStoredEmployees(): Employee[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.EMPLOYEES);
    if (!raw) return INITIAL_EMPLOYEES;
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed) || parsed.length === 0) return INITIAL_EMPLOYEES;

    const existingIds = new Set(parsed.map((e: Employee) => e.id));
    const missing = INITIAL_EMPLOYEES.filter((e) => !existingIds.has(e.id));
    if (missing.length > 0) {
      const merged = [...parsed, ...missing];
      saveStoredEmployees(merged);
      return merged;
    }
    return parsed;
  } catch (e) {
    return INITIAL_EMPLOYEES;
  }
}

export function saveStoredEmployees(employees: Employee[]): void {
  try {
    localStorage.setItem(STORAGE_KEYS.EMPLOYEES, JSON.stringify(employees));
  } catch (e) {
    console.error('Falha ao salvar colaboradores:', e);
  }
}

export function loadStoredSystemDate(): string {
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.SYSTEM_DATE);
    return raw || getTodayStr();
  } catch (e) {
    return getTodayStr();
  }
}

export function saveStoredSystemDate(dateStr: string): void {
  try {
    localStorage.setItem(STORAGE_KEYS.SYSTEM_DATE, dateStr);
  } catch (e) {
    console.error('Falha ao salvar data do sistema:', e);
  }
}

/**
 * Criação opcional de exemplo para teste rápido do algoritmo de encaixe
 */
export function getSampleDemonstrationOrders(baseDate: string): ProductionOrder[] {
  return [
    {
      id: 'dk-ord-001',
      orderNumber: 'DK-1001',
      client: 'Colégio Militar Tiradentes',
      phone: '(11) 98765-4321',
      seller: 'Renan Martins',
      saleDate: baseDate,
      promisedDeadline: addDays(baseDate, 10),
      limitDeadline: addDays(baseDate, 12),
      quantityPieces: 350,
      type: ItemType.CAMISA_ESPORTIVA,
      fabric: FabricType.DRY_FIT,
      technique: PrintTechnique.SUBLIMACAO_TOTAL,
      unitPrice: 42,
      totalValue: 14700,
      priority: Priority.URGENTE,
      status: OrderStatus.PRODUCAO,
      notes: 'Camisas esportivas de interclasse com sublimação total, numeração e nomes individuais.',
      attachments: [{ name: 'layout_tiradentes_v2.pdf', sizeKb: 2450, uploadedAt: baseDate }],
      scheduledDate: addDays(baseDate, 3),
      timeline: createDefaultTimeline(baseDate, addDays(baseDate, 10), 'Renan Martins', PrintTechnique.SUBLIMACAO_TOTAL),
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    },
    {
      id: 'dk-ord-002',
      orderNumber: 'DK-1002',
      client: 'Atlética Predadores Engenharia',
      phone: '(19) 99123-8844',
      seller: 'Camila Rocha',
      saleDate: baseDate,
      promisedDeadline: addDays(baseDate, 15),
      limitDeadline: addDays(baseDate, 16),
      quantityPieces: 220,
      type: ItemType.CAMISA_BASICA,
      fabric: FabricType.ALGODAO_30_1_PENTEADO,
      technique: PrintTechnique.SERIGRAFIA,
      unitPrice: 39,
      totalValue: 8580,
      priority: Priority.NORMAL,
      status: OrderStatus.ARTE,
      notes: 'Camisas em 100% Algodão com estampa em Serigrafia / Silk-screen a 3 cores frente e costas.',
      attachments: [{ name: 'vetores_predadores.ai', sizeKb: 5120, uploadedAt: baseDate }],
      scheduledDate: addDays(baseDate, 7),
      timeline: createDefaultTimeline(baseDate, addDays(baseDate, 15), 'Camila Rocha', PrintTechnique.SERIGRAFIA),
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    },
    {
      id: 'dk-ord-003',
      orderNumber: 'DK-1003',
      client: 'Academia Iron Body Fitness',
      phone: '(31) 98455-1122',
      seller: 'Renan Martins',
      saleDate: baseDate,
      promisedDeadline: addDays(baseDate, 5),
      limitDeadline: addDays(baseDate, 6),
      quantityPieces: 180,
      type: ItemType.CAMISA_REGATA,
      fabric: FabricType.DRY_COLMEIA,
      technique: PrintTechnique.SUBLIMACAO_TOTAL,
      unitPrice: 36,
      totalValue: 6480,
      priority: Priority.SUPER_URGENTE,
      status: OrderStatus.COSTURA,
      notes: 'Regatas cavadas de treino em dry colmeia com estampa total sublimada.',
      attachments: [],
      scheduledDate: addDays(baseDate, 2),
      timeline: createDefaultTimeline(baseDate, addDays(baseDate, 5), 'Renan Martins', PrintTechnique.SUBLIMACAO_TOTAL),
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    },
    {
      id: 'dk-ord-004',
      orderNumber: 'DK-1004',
      client: 'Construtora Aliança Civil',
      phone: '(21) 97111-9988',
      seller: 'Felipe Dias',
      saleDate: baseDate,
      promisedDeadline: addDays(baseDate, 20),
      limitDeadline: addDays(baseDate, 22),
      quantityPieces: 120,
      type: ItemType.CAMISA_POLO,
      fabric: FabricType.PIQUET,
      technique: PrintTechnique.SERIGRAFIA,
      unitPrice: 56,
      totalValue: 6720,
      priority: Priority.NORMAL,
      status: OrderStatus.AGUARDANDO,
      notes: 'Camisas Polo em malha Piquet para equipe de engenharia e campo com serigrafia peito e costas.',
      attachments: [],
      scheduledDate: addDays(baseDate, 12),
      timeline: createDefaultTimeline(baseDate, addDays(baseDate, 20), 'Felipe Dias', PrintTechnique.SERIGRAFIA),
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    },
    {
      id: 'dk-ord-005',
      orderNumber: 'DK-1005',
      client: 'Clube Náutico & Pesca',
      phone: '(47) 98844-3322',
      seller: 'Camila Rocha',
      saleDate: baseDate,
      promisedDeadline: addDays(baseDate, 14),
      limitDeadline: addDays(baseDate, 16),
      quantityPieces: 80,
      type: ItemType.CAMISA_UV,
      fabric: FabricType.MALHA_UV,
      technique: PrintTechnique.SUBLIMACAO_TOTAL,
      unitPrice: 49,
      totalValue: 3920,
      priority: Priority.NORMAL,
      status: OrderStatus.CORTE,
      notes: 'Camisas manga longa com proteção solar UV 50+ e capuz em sublimação total.',
      attachments: [],
      scheduledDate: addDays(baseDate, 6),
      timeline: createDefaultTimeline(baseDate, addDays(baseDate, 14), 'Camila Rocha', PrintTechnique.SUBLIMACAO_TOTAL),
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    },
  ];
}

// Aliases for clean app-wide imports
export const loadOrders = loadStoredOrders;
export const saveOrders = saveStoredOrders;
export const loadSectors = loadStoredSectors;
export const saveSectors = saveStoredSectors;
export const loadEmployees = loadStoredEmployees;
export const saveEmployees = saveStoredEmployees;

export function exportFullBackupJson(): string {
  const data = {
    orders: loadStoredOrders(),
    sectors: loadStoredSectors(),
    employees: loadStoredEmployees(),
    systemDate: loadStoredSystemDate(),
    exportedAt: new Date().toISOString(),
    version: '1.0',
  };
  return JSON.stringify(data, null, 2);
}

export function importBackupJson(jsonString: string): boolean {
  try {
    const data = JSON.parse(jsonString);
    if (data && typeof data === 'object') {
      if (Array.isArray(data.orders)) saveStoredOrders(data.orders);
      if (Array.isArray(data.sectors)) saveStoredSectors(data.sectors);
      if (Array.isArray(data.employees)) saveStoredEmployees(data.employees);
      return true;
    }
    return false;
  } catch (e) {
    console.error('Falha ao importar backup:', e);
    return false;
  }
}

export function resetFactoryData(): void {
  saveStoredOrders([]);
  saveStoredSectors(DEFAULT_SECTORS);
  saveStoredEmployees(INITIAL_EMPLOYEES);
}
