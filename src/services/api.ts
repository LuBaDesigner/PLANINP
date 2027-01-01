import { auth } from '../lib/firebase.ts';
import {
  ClientRecord,
  ProductRecord,
  ProductionOrder,
  UserProfile,
  ItemType,
  FabricType,
  PrintTechnique,
  Priority,
  OrderStatus,
  SectorCapacity,
  Employee,
} from '../types.ts';

async function authFetch(url: string, options: RequestInit = {}): Promise<Response> {
  const user = auth.currentUser;
  const headers = new Headers(options.headers || {});
  if (user) {
    const token = await user.getIdToken();
    headers.set('Authorization', `Bearer ${token}`);
  }
  if (options.body && !headers.has('Content-Type')) {
    headers.set('Content-Type', 'application/json');
  }
  return fetch(url, { ...options, headers });
}

async function parseErrorMessage(res: Response, fallback: string): Promise<string> {
  try {
    const data = await res.json();
    return data?.error || fallback;
  } catch {
    return fallback;
  }
}

export function normalizeItemType(raw: string | undefined | null): ItemType {
  if (!raw) return ItemType.CAMISA_BASICA;
  const values = Object.values(ItemType) as string[];
  if (values.includes(raw)) return raw as ItemType;
  const lower = raw.toLowerCase();
  if (lower.includes('polo')) return ItemType.CAMISA_POLO;
  if (lower.includes('regata')) return ItemType.CAMISA_REGATA;
  if (lower.includes('manga longa')) return ItemType.CAMISA_MANGA_LONGA;
  if (lower.includes('uv')) return ItemType.CAMISA_UV;
  if (lower.includes('esportiva')) return ItemType.CAMISA_ESPORTIVA;
  if (lower.includes('gola v')) return ItemType.CAMISA_GOLA_V;
  if (lower.includes('uniforme')) return ItemType.UNIFORME_EMPRESARIAL;
  if (lower.includes('colete') || lower.includes('outro')) return ItemType.OUTRO;
  return ItemType.CAMISA_BASICA;
}

export function normalizeFabric(raw: string | undefined | null): FabricType {
  if (!raw) return FabricType.DRY_FIT;
  const values = Object.values(FabricType) as string[];
  if (values.includes(raw)) return raw as FabricType;
  const lower = raw.toLowerCase();
  if (lower.includes('colmeia')) return FabricType.DRY_COLMEIA;
  if (lower.includes('dry')) return FabricType.DRY_FIT;
  if (lower.includes('piquet')) return FabricType.PIQUET;
  if (lower.includes('cardado')) return FabricType.ALGODAO_30_1_CARDADO;
  if (lower.includes('algod')) return FabricType.ALGODAO_30_1_PENTEADO;
  if (lower.includes('uv')) return FabricType.MALHA_UV;
  if (lower.includes('pv') || lower.includes('fria')) return FabricType.MALHA_PV;
  if (lower.includes('helanca')) return FabricType.HELANCA;
  return FabricType.OUTRO;
}

export function normalizeTechnique(raw: string | undefined | null): PrintTechnique {
  if (!raw) return PrintTechnique.SUBLIMACAO_TOTAL;
  const values = Object.values(PrintTechnique) as string[];
  if (values.includes(raw)) return raw as PrintTechnique;
  const lower = raw.toLowerCase();
  if (lower.includes('mista')) return PrintTechnique.MISTA;
  if (lower.includes('serigrafia') || lower.includes('silk')) return PrintTechnique.SERIGRAFIA;
  if (lower.includes('localizada')) return PrintTechnique.SUBLIMACAO_LOCALIZADA;
  if (lower.includes('bordado') || lower.includes('dtf') || lower.includes('lisa')) return PrintTechnique.LISA_SEM_ESTAMPA;
  return PrintTechnique.SUBLIMACAO_TOTAL;
}

function normalizePriority(raw: string | undefined | null): Priority {
  if (!raw) return Priority.NORMAL;
  const values = Object.values(Priority) as string[];
  if (values.includes(raw)) return raw as Priority;
  const lower = raw.toLowerCase();
  if (lower.includes('super')) return Priority.SUPER_URGENTE;
  if (lower.includes('urgente') || lower.includes('alta')) return Priority.URGENTE;
  return Priority.NORMAL;
}

function normalizeOrderStatus(raw: string | undefined | null): OrderStatus {
  if (!raw) return OrderStatus.AGUARDANDO;
  if (raw === 'Em Produção') return OrderStatus.PRODUCAO;
  const values = Object.values(OrderStatus) as string[];
  if (values.includes(raw)) return raw as OrderStatus;
  return OrderStatus.PRODUCAO;
}

function mapOrderRow(o: any): ProductionOrder {
  return {
    id: String(o.id),
    orderNumber: o.orderNumber,
    clientId: o.clientId,
    client: o.clientName,
    phone: o.phone || '',
    seller: o.seller || 'Comercial DK',
    saleDate: o.saleDate,
    promisedDeadline: o.promisedDeadline,
    limitDeadline: o.limitDeadline || o.promisedDeadline,
    quantityPieces: Number(o.quantityPieces || 0),
    type: normalizeItemType(o.itemType),
    fabric: normalizeFabric(o.fabric),
    technique: normalizeTechnique(o.technique),
    unitPrice: Number(o.unitPrice || 0),
    totalValue: Number(o.totalValue || 0),
    priority: normalizePriority(o.priority),
    status: normalizeOrderStatus(o.status),
    currentStage: o.currentStage,
    isPaid: Boolean(o.isPaid),
    scheduledDate: o.scheduledDate,
    gridSizes: o.gridSizes,
    notes: o.notes || '',
    responsiblePerson: o.responsiblePerson || 'Encarregado Geral',
    attachments: [],
    timeline: [],
    stages: (o.stages || []).map((s: any) => ({
      id: s.id,
      orderId: s.orderId,
      stageKey: s.stageKey,
      stageName: s.stageName,
      sequence: s.sequence,
      isCompleted: Boolean(s.isCompleted),
      completedAt: s.completedAt,
      completedBy: s.completedBy,
      notes: s.notes,
    })),
    createdAt: o.createdAt,
    updatedAt: o.updatedAt,
  };
}

export const api = {
  // --- AUTH ---
  async syncUser(userData: { uid: string; email: string; displayName?: string | null; photoUrl?: string | null }): Promise<UserProfile> {
    const res = await authFetch('/api/auth/sync', {
      method: 'POST',
      body: JSON.stringify(userData),
    });
    if (!res.ok) throw new Error(await parseErrorMessage(res, 'Falha ao sincronizar usuário com banco de dados'));
    return res.json();
  },

  // --- CLIENTS ---
  async getClients(): Promise<ClientRecord[]> {
    const res = await authFetch('/api/clients');
    if (!res.ok) throw new Error(await parseErrorMessage(res, 'Falha ao carregar lista de clientes'));
    const data = await res.json();
    return data.map((c: any) => ({
      ...c,
      totalOrdersCount: Number(c.totalOrdersCount || 0),
      totalSpent: Number(c.totalSpent || 0),
    }));
  },

  async createClient(clientData: Partial<ClientRecord>): Promise<ClientRecord> {
    const res = await authFetch('/api/clients', {
      method: 'POST',
      body: JSON.stringify(clientData),
    });
    if (!res.ok) {
      throw new Error(await parseErrorMessage(res, 'Erro ao cadastrar cliente'));
    }
    const c = await res.json();
    return {
      ...c,
      totalOrdersCount: Number(c.totalOrdersCount || 0),
      totalSpent: Number(c.totalSpent || 0),
    };
  },

  async updateClient(id: number, clientData: Partial<ClientRecord>): Promise<ClientRecord> {
    const res = await authFetch(`/api/clients/${id}`, {
      method: 'PUT',
      body: JSON.stringify(clientData),
    });
    if (!res.ok) throw new Error(await parseErrorMessage(res, 'Erro ao atualizar cliente'));
    const c = await res.json();
    return {
      ...c,
      totalOrdersCount: Number(c.totalOrdersCount || 0),
      totalSpent: Number(c.totalSpent || 0),
    };
  },

  async deleteClient(id: number): Promise<void> {
    const res = await authFetch(`/api/clients/${id}`, { method: 'DELETE' });
    if (!res.ok) throw new Error(await parseErrorMessage(res, 'Erro ao excluir cliente'));
  },

  async getClientOrders(id: number): Promise<ProductionOrder[]> {
    const res = await authFetch(`/api/clients/${id}/orders`);
    if (!res.ok) throw new Error(await parseErrorMessage(res, 'Erro ao buscar histórico do cliente'));
    const data = await res.json();
    return data.map(mapOrderRow);
  },

  // --- PRODUCTS ---
  async getProducts(): Promise<ProductRecord[]> {
    const res = await authFetch('/api/products');
    if (!res.ok) throw new Error(await parseErrorMessage(res, 'Falha ao carregar catálogo de produtos'));
    const data = await res.json();
    return data.map((p: any) => ({
      ...p,
      itemType: normalizeItemType(p.itemType),
      defaultFabric: normalizeFabric(p.defaultFabric),
      defaultTechnique: normalizeTechnique(p.defaultTechnique),
      basePrice: Number(p.basePrice || 0),
      productionMinutesPerUnit: Number(p.productionMinutesPerUnit || 4.5),
    }));
  },

  async createProduct(productData: Partial<ProductRecord>): Promise<ProductRecord> {
    const res = await authFetch('/api/products', {
      method: 'POST',
      body: JSON.stringify(productData),
    });
    if (!res.ok) {
      throw new Error(await parseErrorMessage(res, 'Erro ao cadastrar produto'));
    }
    const p = await res.json();
    return {
      ...p,
      itemType: normalizeItemType(p.itemType),
      defaultFabric: normalizeFabric(p.defaultFabric),
      defaultTechnique: normalizeTechnique(p.defaultTechnique),
      basePrice: Number(p.basePrice || 0),
      productionMinutesPerUnit: Number(p.productionMinutesPerUnit || 4.5),
    };
  },

  async updateProduct(id: number, productData: Partial<ProductRecord>): Promise<ProductRecord> {
    const res = await authFetch(`/api/products/${id}`, {
      method: 'PUT',
      body: JSON.stringify(productData),
    });
    if (!res.ok) throw new Error(await parseErrorMessage(res, 'Erro ao atualizar produto'));
    const p = await res.json();
    return {
      ...p,
      itemType: normalizeItemType(p.itemType),
      defaultFabric: normalizeFabric(p.defaultFabric),
      defaultTechnique: normalizeTechnique(p.defaultTechnique),
      basePrice: Number(p.basePrice || 0),
      productionMinutesPerUnit: Number(p.productionMinutesPerUnit || 4.5),
    };
  },

  async deleteProduct(id: number): Promise<void> {
    const res = await authFetch(`/api/products/${id}`, { method: 'DELETE' });
    if (!res.ok) throw new Error(await parseErrorMessage(res, 'Erro ao excluir produto'));
  },

  // --- ORDERS ---
  async getOrders(): Promise<ProductionOrder[]> {
    const res = await authFetch('/api/orders');
    if (!res.ok) throw new Error(await parseErrorMessage(res, 'Falha ao carregar pedidos'));
    const data = await res.json();
    return data.map(mapOrderRow);
  },

  async createOrder(orderData: any): Promise<ProductionOrder> {
    const res = await authFetch('/api/orders', {
      method: 'POST',
      body: JSON.stringify(orderData),
    });
    if (!res.ok) {
      throw new Error(await parseErrorMessage(res, 'Erro ao registrar ordem de produção'));
    }
    const o = await res.json();
    return mapOrderRow(o);
  },

  async updateOrder(orderId: string | number, updates: { status?: OrderStatus; scheduledDate?: string; priority?: Priority; notes?: string }): Promise<ProductionOrder> {
    const res = await authFetch(`/api/orders/${orderId}`, {
      method: 'PATCH',
      body: JSON.stringify(updates),
    });
    if (!res.ok) throw new Error(await parseErrorMessage(res, 'Erro ao atualizar pedido'));
    const o = await res.json();
    return mapOrderRow(o);
  },

  // "avançou? Check" -> avançar para próxima etapa
  async advanceStage(orderId: string | number, responsibleName?: string): Promise<ProductionOrder> {
    const res = await authFetch(`/api/orders/${orderId}/advance-stage`, {
      method: 'PATCH',
      body: JSON.stringify({ responsibleName }),
    });
    if (!res.ok) throw new Error(await parseErrorMessage(res, 'Erro ao avançar etapa'));
    const o = await res.json();
    return mapOrderRow(o);
  },

  // Toggle ou marcar etapa individual
  async toggleStage(orderId: string | number, stageKey: string, isCompleted: boolean, responsibleName?: string): Promise<ProductionOrder> {
    const res = await authFetch(`/api/orders/${orderId}/toggle-stage`, {
      method: 'PATCH',
      body: JSON.stringify({ stageKey, isCompleted, responsibleName }),
    });
    if (!res.ok) throw new Error(await parseErrorMessage(res, 'Erro ao alterar etapa'));
    const o = await res.json();
    return mapOrderRow(o);
  },

  async deleteOrder(orderId: string | number): Promise<void> {
    const res = await authFetch(`/api/orders/${orderId}`, { method: 'DELETE' });
    if (!res.ok) throw new Error(await parseErrorMessage(res, 'Erro ao excluir pedido'));
  },

  // --- SECTORS & EMPLOYEES ---
  async getSectors(): Promise<SectorCapacity[]> {
    const res = await authFetch('/api/sectors');
    if (!res.ok) throw new Error(await parseErrorMessage(res, 'Falha ao carregar setores'));
    const data = await res.json();
    return data.map((s: any) => ({
      id: String(s.id),
      key: s.key,
      name: s.name,
      dailyCapacity: Number(s.dailyCapacity),
      unit: s.unit,
      standardMinutesPerUnit: Number(s.standardMinutesPerUnit),
      activeEmployeesCount: Number(s.activeEmployeesCount),
      iconName: s.iconName || 'Layers',
    }));
  },

  async saveSectors(sectorsList: SectorCapacity[]): Promise<SectorCapacity[]> {
    const updated: SectorCapacity[] = [];
    for (const sec of sectorsList) {
      const numericId = Number(sec.id);
      if (Number.isNaN(numericId)) {
        updated.push(sec);
        continue;
      }
      const res = await authFetch(`/api/sectors/${numericId}`, {
        method: 'PUT',
        body: JSON.stringify({
          dailyCapacity: sec.dailyCapacity,
          activeEmployeesCount: sec.activeEmployeesCount,
          standardMinutesPerUnit: sec.standardMinutesPerUnit,
        }),
      });
      if (!res.ok) throw new Error(await parseErrorMessage(res, `Erro ao salvar setor ${sec.name}`));
      const saved = await res.json();
      updated.push({
        id: String(saved.id),
        key: saved.key,
        name: saved.name,
        dailyCapacity: Number(saved.dailyCapacity),
        unit: saved.unit,
        standardMinutesPerUnit: Number(saved.standardMinutesPerUnit),
        activeEmployeesCount: Number(saved.activeEmployeesCount),
        iconName: saved.iconName || 'Layers',
      });
    }
    return updated;
  },

  async getEmployees(): Promise<Employee[]> {
    const res = await authFetch('/api/employees');
    if (!res.ok) throw new Error(await parseErrorMessage(res, 'Falha ao carregar equipe'));
    const data = await res.json();
    return data.map((e: any) => ({
      id: String(e.id),
      name: e.name,
      sectorKey: e.sectorKey,
      role: e.role,
      shift: e.shift,
      active: Boolean(e.active),
      dailyCapacityEstimated: Number(e.dailyCapacityEstimated || 80),
    }));
  },

  async saveEmployees(employeesList: Employee[]): Promise<Employee[]> {
    const res = await authFetch('/api/employees/bulk', {
      method: 'PUT',
      body: JSON.stringify({ employees: employeesList }),
    });
    if (!res.ok) throw new Error(await parseErrorMessage(res, 'Erro ao salvar equipe de produção'));
    const data = await res.json();
    return data.map((e: any) => ({
      id: String(e.id),
      name: e.name,
      sectorKey: e.sectorKey,
      role: e.role,
      shift: e.shift,
      active: Boolean(e.active),
      dailyCapacityEstimated: Number(e.dailyCapacityEstimated || 80),
    }));
  },
};
