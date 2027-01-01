import { db } from './index.ts';
import { sectors, employees, products, clients, orders, orderStages } from './schema.ts';
import { count } from 'drizzle-orm';
import { DEFAULT_SECTORS, INITIAL_EMPLOYEES } from '../data/defaults.ts';
import { ItemType, FabricType, PrintTechnique, Priority, OrderStatus } from '../types.ts';

function formatRelativeDate(offsetDays: number): string {
  const d = new Date();
  d.setDate(d.getDate() + offsetDays);
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

export async function seedDatabaseIfEmpty() {
  try {
    // 1. Check sectors
    const sectorCount = await db.select({ val: count() }).from(sectors);
    if (Number(sectorCount[0]?.val || 0) === 0) {
      console.log('Seeding sectors...');
      for (const s of DEFAULT_SECTORS) {
        await db.insert(sectors).values({
          key: s.key,
          name: s.name,
          dailyCapacity: s.dailyCapacity,
          unit: s.unit,
          standardMinutesPerUnit: s.standardMinutesPerUnit.toString(),
          activeEmployeesCount: s.activeEmployeesCount,
          iconName: s.iconName,
        });
      }
    }

    // 2. Check employees
    const empCount = await db.select({ val: count() }).from(employees);
    if (Number(empCount[0]?.val || 0) === 0) {
      console.log('Seeding employees...');
      for (const e of INITIAL_EMPLOYEES) {
        await db.insert(employees).values({
          name: e.name,
          sectorKey: e.sectorKey,
          role: e.role,
          shift: e.shift,
          active: e.active,
          dailyCapacityEstimated: e.dailyCapacityEstimated || 500,
        });
      }
    }

    // 3. Check products
    const prodCount = await db.select({ val: count() }).from(products);
    if (Number(prodCount[0]?.val || 0) === 0) {
      console.log('Seeding initial products catalog...');
      const initialProducts = [
        {
          name: 'Camisa Básica Gola Redonda',
          itemType: ItemType.CAMISA_BASICA,
          defaultFabric: FabricType.DRY_FIT,
          defaultTechnique: PrintTechnique.SUBLIMACAO_TOTAL,
          basePrice: '38.00',
          productionMinutesPerUnit: '3.8',
          description: 'Modelo clássico esportivo e promocional com acabamento reforçado ombro a ombro.',
        },
        {
          name: 'Camisa Polo Empresarial',
          itemType: ItemType.CAMISA_POLO,
          defaultFabric: FabricType.PIQUET,
          defaultTechnique: PrintTechnique.LISA_SEM_ESTAMPA,
          basePrice: '58.00',
          productionMinutesPerUnit: '6.5',
          description: 'Uniforme corporativo com peitilho reforçado, botões tingidos e gola retilínea (DTF / Bordado).',
        },
        {
          name: 'Regata Esportiva / Treino',
          itemType: ItemType.CAMISA_REGATA,
          defaultFabric: FabricType.DRY_FIT,
          defaultTechnique: PrintTechnique.SUBLIMACAO_TOTAL,
          basePrice: '32.00',
          productionMinutesPerUnit: '2.9',
          description: 'Ideal para academias, corridas e fardamentos de atletas com alta transpiração.',
        },
        {
          name: 'Camiseta Algodão Fio 30.1',
          itemType: ItemType.CAMISA_BASICA,
          defaultFabric: FabricType.ALGODAO_30_1_PENTEADO,
          defaultTechnique: PrintTechnique.SERIGRAFIA,
          basePrice: '44.00',
          productionMinutesPerUnit: '4.2',
          description: 'Toque macio para eventos, marcas próprias e fardamentos urbanos casuais.',
        },
        {
          name: 'Camisa Proteção UV50+ Manga Longa',
          itemType: ItemType.CAMISA_UV,
          defaultFabric: FabricType.MALHA_UV,
          defaultTechnique: PrintTechnique.SUBLIMACAO_TOTAL,
          basePrice: '48.00',
          productionMinutesPerUnit: '5.0',
          description: 'Proteção solar certificada para pesca, equipes de campo e operários externos.',
        },
        {
          name: 'Uniforme Profissional / Corporativo',
          itemType: ItemType.UNIFORME_EMPRESARIAL,
          defaultFabric: FabricType.MALHA_PV,
          defaultTechnique: PrintTechnique.SERIGRAFIA,
          basePrice: '46.00',
          productionMinutesPerUnit: '4.8',
          description: 'Alta durabilidade para equipes operacionais, indústrias e prestadores de serviço.',
        },
      ];

      for (const p of initialProducts) {
        await db.insert(products).values(p);
      }
    }

    // 4. Check clients
    const clientCount = await db.select({ val: count() }).from(clients);
    if (Number(clientCount[0]?.val || 0) === 0) {
      console.log('Seeding initial clients...');
      const initialClients = [
        {
          name: 'Academia Performance Pro',
          tradeName: 'Iron Fitness Ltda',
          document: '23.456.789/0001-90',
          phone: '(11) 98765-4321',
          email: 'contato@ironfitness.com.br',
          city: 'São Paulo - SP',
          notes: 'Cliente recorrente de regatas e camisas dry fit para professores e alunos.',
          totalOrdersCount: 1,
          totalSpent: '7600.00',
        },
        {
          name: 'Colégio Futuro & Saber',
          tradeName: 'Instituto Educacional Futuro',
          document: '12.890.345/0001-12',
          phone: '(11) 97654-3210',
          email: 'compras@colegiofuturo.edu.br',
          city: 'Campinas - SP',
          notes: 'Fardamento escolar anual e camisas do terceirão.',
          totalOrdersCount: 1,
          totalSpent: '17400.00',
        },
        {
          name: 'Cervejaria Artesanal Rota 66',
          tradeName: 'Rota 66 Bebidas Eireli',
          document: '45.678.901/0001-34',
          phone: '(19) 99887-7665',
          email: 'financeiro@rota66beer.com.br',
          city: 'Ribeirão Preto - SP',
          notes: 'Polos para atendentes e camisetas promocionais de eventos.',
          totalOrdersCount: 1,
          totalSpent: '5040.00',
        },
      ];

      for (const c of initialClients) {
        await db.insert(clients).values(c);
      }
    }

    // 5. Check orders
    const orderCount = await db.select({ val: count() }).from(orders);
    if (Number(orderCount[0]?.val || 0) === 0) {
      console.log('Seeding initial sample orders with production stages...');
      const clientList = await db.select().from(clients);
      const c1 = clientList[0];
      const c2 = clientList[1];
      const c3 = clientList[2];

      const initialOrdersData = [
        {
          orderNumber: 'DK-1001',
          clientId: c1 ? c1.id : null,
          clientName: c1 ? c1.name : 'Academia Performance Pro',
          phone: '(11) 98765-4321',
          seller: 'Comercial DK',
          saleDate: formatRelativeDate(-2),
          promisedDeadline: formatRelativeDate(8),
          limitDeadline: formatRelativeDate(10),
          quantityPieces: 200,
          itemType: ItemType.CAMISA_BASICA,
          fabric: FabricType.DRY_FIT,
          technique: PrintTechnique.SUBLIMACAO_TOTAL,
          unitPrice: '38.00',
          totalValue: '7600.00',
          priority: Priority.NORMAL,
          status: OrderStatus.PRODUCAO,
          currentStage: 'CORTE_ENFESTO',
          isPaid: true,
          scheduledDate: formatRelativeDate(2),
          gridSizes: JSON.stringify({ P: 40, M: 80, G: 60, GG: 20 }),
          notes: 'Gola careca, estampa geométrica degradê azul com cinza.',
          responsiblePerson: 'Carlos Silva (PCP)',
        },
        {
          orderNumber: 'DK-1002',
          clientId: c2 ? c2.id : null,
          clientName: c2 ? c2.name : 'Colégio Futuro & Saber',
          phone: '(11) 97654-3210',
          seller: 'Juliana Vendas',
          saleDate: formatRelativeDate(-1),
          promisedDeadline: formatRelativeDate(14),
          limitDeadline: formatRelativeDate(16),
          quantityPieces: 300,
          itemType: ItemType.CAMISA_POLO,
          fabric: FabricType.PIQUET,
          technique: PrintTechnique.LISA_SEM_ESTAMPA,
          unitPrice: '58.00',
          totalValue: '17400.00',
          priority: Priority.URGENTE,
          status: OrderStatus.PRODUCAO,
          currentStage: 'ARTE_APROVADA',
          isPaid: true,
          scheduledDate: formatRelativeDate(4),
          gridSizes: JSON.stringify({ '12': 30, '14': 50, P: 70, M: 100, G: 50 }),
          notes: 'Logo aplicado no peito esquerdo e costas.',
          responsiblePerson: 'Carlos Silva (PCP)',
        },
        {
          orderNumber: 'DK-1003',
          clientId: c3 ? c3.id : null,
          clientName: c3 ? c3.name : 'Cervejaria Artesanal Rota 66',
          phone: '(19) 99887-7665',
          seller: 'Comercial DK',
          saleDate: formatRelativeDate(0),
          promisedDeadline: formatRelativeDate(11),
          limitDeadline: formatRelativeDate(13),
          quantityPieces: 120,
          itemType: ItemType.CAMISA_BASICA,
          fabric: FabricType.ALGODAO_30_1_PENTEADO,
          technique: PrintTechnique.SERIGRAFIA,
          unitPrice: '42.00',
          totalValue: '5040.00',
          priority: Priority.URGENTE,
          status: OrderStatus.AGUARDANDO,
          currentStage: 'FECHAMENTO_GRADE',
          isPaid: true,
          scheduledDate: formatRelativeDate(3),
          gridSizes: JSON.stringify({ P: 20, M: 50, G: 40, GG: 10 }),
          notes: 'Estampa silk dourada e branca. Cliente solicitou entrega antecipada.',
          responsiblePerson: 'Carlos Silva (PCP)',
        },
      ];

      const defaultStages = [
        { key: 'PAGO', name: '1. Pedido Pago & Confirmado', seq: 1 },
        { key: 'ARTE_CRIACAO', name: '2. Arte & Criação Visual', seq: 2 },
        { key: 'ARTE_APROVADA', name: '3. Aprovação da Arte pelo Cliente', seq: 3 },
        { key: 'FECHAMENTO_GRADE', name: '4. Fechamento da Grade (P, M, G, GG)', seq: 4 },
        { key: 'CORTE_ENFESTO', name: '5. Corte & Enfestamento', seq: 5 },
        { key: 'IMPRESSAO_PLOTTER', name: '6. Impressão Plotter (Papel)', seq: 6 },
        { key: 'ESTAMPARIA', name: '7. Sublimação / Estamparia', seq: 7 },
        { key: 'COSTURA_MONTAGEM', name: '8. Costura & Montagem', seq: 8 },
        { key: 'ACABAMENTO_REVISAO', name: '9. Acabamento, Limpeza & Revisão', seq: 9 },
        { key: 'EXPEDICAO_EMBALAGEM', name: '10. Separação & Embalagem', seq: 10 },
        { key: 'ENTREGUE', name: '11. Entregue / Despachado', seq: 11 },
      ];

      for (const ordData of initialOrdersData) {
        const inserted = await db.insert(orders).values(ordData).returning();
        const ord = inserted[0];
        if (ord) {
          const currentStageIdx = defaultStages.findIndex((s) => s.key === ord.currentStage);
          for (let i = 0; i < defaultStages.length; i++) {
            const st = defaultStages[i];
            const isCompleted = i <= (currentStageIdx >= 0 ? currentStageIdx : 0);
            await db.insert(orderStages).values({
              orderId: ord.id,
              stageKey: st.key,
              stageName: st.name,
              sequence: st.seq,
              isCompleted,
              completedAt: isCompleted ? new Date().toLocaleString('pt-BR') : null,
              completedBy: isCompleted ? 'Carlos Silva (PCP)' : null,
            });
          }
        }
      }
    }

    console.log('Database seeding complete!');
  } catch (err) {
    console.error('Database seeding error:', err);
  }
}
