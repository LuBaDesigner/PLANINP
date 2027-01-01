import express from 'express';
import path from 'path';
import { createServer as createViteServer } from 'vite';
import { db } from './src/db/index.ts';
import {
  clients,
  products,
  orders,
  orderStages,
  sectors,
  employees,
} from './src/db/schema.ts';
import { eq, desc, asc, sql, and } from 'drizzle-orm';
import { seedDatabaseIfEmpty } from './src/db/seed.ts';
import { requireAuth, AuthRequest } from './src/middleware/auth.ts';
import { getOrCreateUser } from './src/db/users.ts';

const STAGES_FLOW = [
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

let seedPromise: Promise<void> | null = null;
function ensureSeeded(): Promise<void> {
  if (!seedPromise) {
    seedPromise = seedDatabaseIfEmpty().catch((err) => {
      console.error('Lazy seed error:', err);
      seedPromise = null;
    });
  }
  return seedPromise;
}

async function startServer() {
  const app = express();
  const PORT = 3000;

  app.use(express.json());

  // --- API HEALTH (Public) ---
  app.get('/api/health', (_req, res) => {
    res.json({ status: 'ok', time: new Date().toISOString() });
  });

  // --- AUTH ME / SYNC (Protected) ---
  app.post('/api/auth/sync', requireAuth, async (req: AuthRequest, res) => {
    try {
      await ensureSeeded();
      const uid = req.user!.uid;
      const email = req.user!.email || req.body.email;
      const displayName = req.body.displayName ?? req.user!.name ?? null;
      const photoUrl = req.body.photoUrl ?? req.user!.picture ?? null;

      if (!uid || !email) {
        return res.status(400).json({ error: 'UID e Email são obrigatórios' });
      }
      const user = await getOrCreateUser(uid, email, displayName, photoUrl);
      res.json(user);
    } catch (err: any) {
      console.error('Error syncing user:', err);
      res.status(500).json({ error: 'Falha ao sincronizar usuário com banco de dados' });
    }
  });

  // --- CLIENTS API (Auth temporarily disabled during development) ---
  app.get('/api/clients', async (_req, res) => {
    try {
      await ensureSeeded();
      const clientList = await db.select().from(clients).orderBy(asc(clients.name));
      res.json(clientList);
    } catch (err: any) {
      console.error('Error fetching clients:', err);
      res.status(500).json({ error: 'Falha ao buscar clientes' });
    }
  });

  app.post('/api/clients', async (req, res) => {
    try {
      const { name, tradeName, document, phone, email, city, notes } = req.body;
      if (!name?.trim() || !phone?.trim()) {
        return res.status(400).json({ error: 'Nome e Telefone são obrigatórios.' });
      }

      const inserted = await db.insert(clients).values({
        name: name.trim(),
        tradeName: tradeName?.trim() || null,
        document: document?.trim() || null,
        phone: phone.trim(),
        email: email?.trim() || null,
        city: city?.trim() || null,
        notes: notes?.trim() || null,
        totalOrdersCount: 0,
        totalSpent: '0',
      }).returning();

      res.status(201).json(inserted[0]);
    } catch (err: any) {
      console.error('Error creating client:', err);
      res.status(500).json({ error: 'Falha ao cadastrar cliente' });
    }
  });

  app.put('/api/clients/:id', async (req, res) => {
    try {
      const id = parseInt(req.params.id, 10);
      if (Number.isNaN(id)) {
        return res.status(400).json({ error: 'ID de cliente inválido' });
      }
      const { name, tradeName, document, phone, email, city, notes } = req.body;
      if (!name?.trim() || !phone?.trim()) {
        return res.status(400).json({ error: 'Nome e Telefone são obrigatórios.' });
      }

      const updated = await db.update(clients)
        .set({
          name: name.trim(),
          tradeName: tradeName?.trim() || null,
          document: document?.trim() || null,
          phone: phone.trim(),
          email: email?.trim() || null,
          city: city?.trim() || null,
          notes: notes?.trim() || null,
          updatedAt: new Date(),
        })
        .where(eq(clients.id, id))
        .returning();

      if (!updated.length) {
        return res.status(404).json({ error: 'Cliente não encontrado' });
      }
      res.json(updated[0]);
    } catch (err: any) {
      console.error('Error updating client:', err);
      res.status(500).json({ error: 'Falha ao atualizar cliente' });
    }
  });

  app.delete('/api/clients/:id', async (req, res) => {
    try {
      const id = parseInt(req.params.id, 10);
      if (Number.isNaN(id)) {
        return res.status(400).json({ error: 'ID de cliente inválido' });
      }

      const deleted = await db.transaction(async (tx) => {
        await tx.update(orders)
          .set({ clientId: null })
          .where(eq(orders.clientId, id));
        return tx.delete(clients).where(eq(clients.id, id)).returning();
      });

      if (!deleted.length) {
        return res.status(404).json({ error: 'Cliente não encontrado' });
      }
      res.json({ success: true, message: 'Cliente excluído com sucesso' });
    } catch (err: any) {
      console.error('Error deleting client:', err);
      res.status(500).json({ error: 'Falha ao excluir cliente' });
    }
  });

  app.get('/api/clients/:id/orders', async (req, res) => {
    try {
      const id = parseInt(req.params.id, 10);
      if (Number.isNaN(id)) {
        return res.status(400).json({ error: 'ID de cliente inválido' });
      }
      const clientOrders = await db.select().from(orders).where(eq(orders.clientId, id)).orderBy(desc(orders.id));
      res.json(clientOrders);
    } catch (err: any) {
      console.error('Error fetching client orders:', err);
      res.status(500).json({ error: 'Falha ao buscar histórico do cliente' });
    }
  });

  // --- PRODUCTS API (Auth temporarily disabled during development) ---
  app.get('/api/products', async (_req, res) => {
    try {
      await ensureSeeded();
      const prodList = await db.select().from(products).orderBy(asc(products.name));
      res.json(prodList);
    } catch (err: any) {
      console.error('Error fetching products:', err);
      res.status(500).json({ error: 'Falha ao buscar catálogo de produtos' });
    }
  });

  app.post('/api/products', async (req, res) => {
    try {
      const { name, itemType, defaultFabric, defaultTechnique, basePrice, productionMinutesPerUnit, description } = req.body;
      if (!name?.trim() || !itemType?.trim() || basePrice === undefined || Number(basePrice) <= 0) {
        return res.status(400).json({ error: 'Nome, tipo de item e preço positivo são obrigatórios.' });
      }

      const inserted = await db.insert(products).values({
        name: name.trim(),
        itemType: itemType.trim(),
        defaultFabric: defaultFabric?.trim() || 'Dry Fit (Poliéster Esportivo)',
        defaultTechnique: defaultTechnique?.trim() || 'Sublimação Total',
        basePrice: String(Number(basePrice).toFixed(2)),
        productionMinutesPerUnit: productionMinutesPerUnit ? String(Number(productionMinutesPerUnit)) : '4.5',
        description: description?.trim() || null,
        active: true,
      }).returning();

      res.status(201).json(inserted[0]);
    } catch (err: any) {
      console.error('Error creating product:', err);
      res.status(500).json({ error: 'Falha ao cadastrar produto' });
    }
  });

  app.put('/api/products/:id', async (req, res) => {
    try {
      const id = parseInt(req.params.id, 10);
      if (Number.isNaN(id)) {
        return res.status(400).json({ error: 'ID de produto inválido' });
      }
      const { name, itemType, defaultFabric, defaultTechnique, basePrice, productionMinutesPerUnit, description, active } = req.body;
      if (!name?.trim() || !itemType?.trim() || basePrice === undefined || Number(basePrice) <= 0) {
        return res.status(400).json({ error: 'Nome, tipo de item e preço positivo são obrigatórios.' });
      }

      const updated = await db.update(products)
        .set({
          name: name.trim(),
          itemType: itemType.trim(),
          defaultFabric: defaultFabric?.trim() || 'Dry Fit (Poliéster Esportivo)',
          defaultTechnique: defaultTechnique?.trim() || 'Sublimação Total',
          basePrice: String(Number(basePrice).toFixed(2)),
          productionMinutesPerUnit: productionMinutesPerUnit ? String(Number(productionMinutesPerUnit)) : '4.5',
          description: description?.trim() || null,
          active: active !== undefined ? Boolean(active) : true,
        })
        .where(eq(products.id, id))
        .returning();

      if (!updated.length) {
        return res.status(404).json({ error: 'Produto não encontrado' });
      }
      res.json(updated[0]);
    } catch (err: any) {
      console.error('Error updating product:', err);
      res.status(500).json({ error: 'Falha ao atualizar produto' });
    }
  });

  app.delete('/api/products/:id', async (req, res) => {
    try {
      const id = parseInt(req.params.id, 10);
      if (Number.isNaN(id)) {
        return res.status(400).json({ error: 'ID de produto inválido' });
      }
      const deleted = await db.delete(products).where(eq(products.id, id)).returning();
      if (!deleted.length) {
        return res.status(404).json({ error: 'Produto não encontrado' });
      }
      res.json({ success: true, message: 'Produto removido com sucesso' });
    } catch (err: any) {
      console.error('Error deleting product:', err);
      res.status(500).json({ error: 'Falha ao excluir produto' });
    }
  });

  // --- ORDERS API (Auth temporarily disabled during development) ---
  app.get('/api/orders', async (_req, res) => {
    try {
      await ensureSeeded();
      const allOrders = await db.select().from(orders).orderBy(desc(orders.id));
      const allStages = await db.select().from(orderStages).orderBy(asc(orderStages.sequence));

      const stagesByOrder: Record<number, any[]> = {};
      for (const st of allStages) {
        if (!stagesByOrder[st.orderId]) {
          stagesByOrder[st.orderId] = [];
        }
        stagesByOrder[st.orderId].push(st);
      }

      const ordersWithStages = allOrders.map((ord) => ({
        ...ord,
        stages: stagesByOrder[ord.id] || [],
      }));

      res.json(ordersWithStages);
    } catch (err: any) {
      console.error('Error fetching orders:', err);
      res.status(500).json({ error: 'Falha ao carregar ordens de produção' });
    }
  });

  app.post('/api/orders', async (req, res) => {
    try {
      const {
        orderNumber,
        clientId,
        clientName,
        phone,
        seller,
        saleDate,
        promisedDeadline,
        limitDeadline,
        quantityPieces,
        itemType,
        fabric,
        technique,
        unitPrice,
        priority,
        scheduledDate,
        gridSizes,
        notes,
        responsiblePerson,
      } = req.body;

      if (!orderNumber?.trim() || !clientName?.trim() || !quantityPieces || Number(quantityPieces) <= 0 || !scheduledDate) {
        return res.status(400).json({ error: 'Número do pedido, cliente, quantidade positiva e data de produção são obrigatórios.' });
      }

      const cleanOrderNumber = orderNumber.trim();
      const existingByNum = await db.select({ id: orders.id }).from(orders).where(eq(orders.orderNumber, cleanOrderNumber));
      if (existingByNum.length > 0) {
        return res.status(409).json({ error: `O número de pedido "${cleanOrderNumber}" já está em uso. Altere o código do pedido.` });
      }

      const effectivePromised = promisedDeadline || scheduledDate;
      const effectiveLimit = limitDeadline || effectivePromised;
      const totalVal = (Number(quantityPieces) * Number(unitPrice || 0)).toFixed(2);

      const createdPayload = await db.transaction(async (tx) => {
        const insertedOrders = await tx.insert(orders).values({
          orderNumber: cleanOrderNumber,
          clientId: clientId ? Number(clientId) : null,
          clientName: clientName.trim(),
          phone: phone?.trim() || null,
          seller: seller?.trim() || 'Comercial DK',
          saleDate: saleDate || new Date().toISOString().split('T')[0],
          promisedDeadline: effectivePromised,
          limitDeadline: effectiveLimit,
          quantityPieces: Number(quantityPieces),
          itemType: itemType || 'Camisa Básica (Gola Redonda)',
          fabric: fabric || 'Dry Fit (Poliéster Esportivo)',
          technique: technique || 'Sublimação Total',
          unitPrice: String(Number(unitPrice || 0).toFixed(2)),
          totalValue: totalVal,
          priority: priority || 'Normal',
          status: 'Produção',
          currentStage: 'PAGO',
          isPaid: true,
          scheduledDate,
          gridSizes: typeof gridSizes === 'string' ? gridSizes : JSON.stringify(gridSizes || {}),
          notes: notes?.trim() || null,
          responsiblePerson: responsiblePerson?.trim() || 'Encarregado Geral',
        }).returning();

        const newOrder = insertedOrders[0];

        const nowStr = new Date().toLocaleString('pt-BR');
        for (const st of STAGES_FLOW) {
          const isCompleted = st.key === 'PAGO';
          await tx.insert(orderStages).values({
            orderId: newOrder.id,
            stageKey: st.key,
            stageName: st.name,
            sequence: st.seq,
            isCompleted,
            completedAt: isCompleted ? nowStr : null,
            completedBy: isCompleted ? (responsiblePerson?.trim() || 'Comercial') : null,
          });
        }

        if (clientId) {
          await tx.update(clients)
            .set({
              totalOrdersCount: sql`${clients.totalOrdersCount} + 1`,
              totalSpent: sql`${clients.totalSpent} + ${totalVal}`,
              updatedAt: new Date(),
            })
            .where(eq(clients.id, Number(clientId)));
        }

        const stagesList = await tx.select().from(orderStages)
          .where(eq(orderStages.orderId, newOrder.id))
          .orderBy(asc(orderStages.sequence));

        return {
          ...newOrder,
          stages: stagesList,
        };
      });

      res.status(201).json(createdPayload);
    } catch (err: any) {
      console.error('Error creating order:', err);
      res.status(500).json({ error: 'Falha ao registrar ordem de produção' });
    }
  });

  // UPDATE ORDER STATUS / DETAILS
  app.patch('/api/orders/:id', async (req, res) => {
    try {
      const orderId = parseInt(req.params.id, 10);
      if (Number.isNaN(orderId)) {
        return res.status(400).json({ error: 'ID de pedido inválido' });
      }

      const { status, scheduledDate, priority, notes } = req.body;
      const updates: Record<string, any> = { updatedAt: new Date() };
      if (status !== undefined) updates.status = status;
      if (scheduledDate !== undefined) updates.scheduledDate = scheduledDate;
      if (priority !== undefined) updates.priority = priority;
      if (notes !== undefined) updates.notes = notes;

      const updated = await db.update(orders)
        .set(updates)
        .where(eq(orders.id, orderId))
        .returning();

      if (!updated.length) {
        return res.status(404).json({ error: 'Pedido não encontrado' });
      }

      const stagesList = await db.select().from(orderStages)
        .where(eq(orderStages.orderId, orderId))
        .orderBy(asc(orderStages.sequence));

      res.json({
        ...updated[0],
        stages: stagesList,
      });
    } catch (err: any) {
      console.error('Error updating order:', err);
      res.status(500).json({ error: 'Falha ao atualizar ordem de produção' });
    }
  });

  // ADVANCE STAGE: The single responsible user clicks "Avançar Etapa" / Check
  app.patch('/api/orders/:id/advance-stage', async (req, res) => {
    try {
      const orderId = parseInt(req.params.id, 10);
      if (Number.isNaN(orderId)) {
        return res.status(400).json({ error: 'ID de pedido inválido' });
      }

      const { responsibleName } = req.body;
      const nowStr = new Date().toLocaleString('pt-BR');

      const existingOrder = await db.select().from(orders).where(eq(orders.id, orderId));
      if (!existingOrder.length) {
        return res.status(404).json({ error: 'Pedido não encontrado' });
      }

      const existingStages = await db.select().from(orderStages)
        .where(eq(orderStages.orderId, orderId))
        .orderBy(asc(orderStages.sequence));

      if (!existingStages.length) {
        return res.status(404).json({ error: 'Etapas não encontradas para este pedido' });
      }

      const nextStage = existingStages.find((s) => !s.isCompleted);
      if (!nextStage) {
        return res.json({
          ...existingOrder[0],
          stages: existingStages,
        });
      }

      await db.transaction(async (tx) => {
        await tx.update(orderStages)
          .set({
            isCompleted: true,
            completedAt: nowStr,
            completedBy: responsibleName?.trim() || 'Encarregado Geral',
          })
          .where(eq(orderStages.id, nextStage.id));

        const isLastStage = nextStage.stageKey === 'ENTREGUE';
        const updatedStatus = isLastStage ? 'Concluído' : 'Produção';

        await tx.update(orders)
          .set({
            currentStage: nextStage.stageKey,
            status: updatedStatus,
            updatedAt: new Date(),
          })
          .where(eq(orders.id, orderId));
      });

      const updatedOrder = await db.select().from(orders).where(eq(orders.id, orderId));
      const updatedStages = await db.select().from(orderStages)
        .where(eq(orderStages.orderId, orderId))
        .orderBy(asc(orderStages.sequence));

      res.json({
        ...updatedOrder[0],
        stages: updatedStages,
      });
    } catch (err: any) {
      console.error('Error advancing stage:', err);
      res.status(500).json({ error: 'Falha ao avançar etapa' });
    }
  });

  // TOGGLE OR SET SPECIFIC STAGE CHECK
  app.patch('/api/orders/:id/toggle-stage', async (req, res) => {
    try {
      const orderId = parseInt(req.params.id, 10);
      if (Number.isNaN(orderId)) {
        return res.status(400).json({ error: 'ID de pedido inválido' });
      }

      const { stageKey, isCompleted, responsibleName } = req.body;
      if (!stageKey) {
        return res.status(400).json({ error: 'stageKey é obrigatório' });
      }

      const existingOrder = await db.select().from(orders).where(eq(orders.id, orderId));
      if (!existingOrder.length) {
        return res.status(404).json({ error: 'Pedido não encontrado' });
      }

      const nowStr = new Date().toLocaleString('pt-BR');

      await db.transaction(async (tx) => {
        await tx.update(orderStages)
          .set({
            isCompleted: Boolean(isCompleted),
            completedAt: isCompleted ? nowStr : null,
            completedBy: isCompleted ? (responsibleName?.trim() || 'Encarregado') : null,
          })
          .where(and(eq(orderStages.orderId, orderId), eq(orderStages.stageKey, stageKey)));

        const allStages = await tx.select().from(orderStages)
          .where(eq(orderStages.orderId, orderId))
          .orderBy(asc(orderStages.sequence));

        const allDone = allStages.length > 0 && allStages.every((s) => s.isCompleted);
        const lastCompleted = [...allStages].reverse().find((s) => s.isCompleted);

        await tx.update(orders)
          .set({
            currentStage: lastCompleted ? lastCompleted.stageKey : 'PAGO',
            status: allDone ? 'Concluído' : 'Produção',
            updatedAt: new Date(),
          })
          .where(eq(orders.id, orderId));
      });

      const updatedOrder = await db.select().from(orders).where(eq(orders.id, orderId));
      const allStages = await db.select().from(orderStages)
        .where(eq(orderStages.orderId, orderId))
        .orderBy(asc(orderStages.sequence));

      res.json({
        ...updatedOrder[0],
        stages: allStages,
      });
    } catch (err: any) {
      console.error('Error toggling stage:', err);
      res.status(500).json({ error: 'Falha ao atualizar marcação de etapa' });
    }
  });

  app.delete('/api/orders/:id', async (req, res) => {
    try {
      const id = parseInt(req.params.id, 10);
      if (Number.isNaN(id)) {
        return res.status(400).json({ error: 'ID de pedido inválido' });
      }

      const deleted = await db.transaction(async (tx) => {
        const existing = await tx.select().from(orders).where(eq(orders.id, id));
        if (!existing.length) {
          return null;
        }
        const ord = existing[0];

        await tx.delete(orderStages).where(eq(orderStages.orderId, id));
        await tx.delete(orders).where(eq(orders.id, id));

        if (ord.clientId) {
          const val = Number(ord.totalValue || 0).toFixed(2);
          await tx.update(clients)
            .set({
              totalOrdersCount: sql`GREATEST(0, ${clients.totalOrdersCount} - 1)`,
              totalSpent: sql`GREATEST(0, ${clients.totalSpent} - ${val})`,
              updatedAt: new Date(),
            })
            .where(eq(clients.id, ord.clientId));
        }
        return ord;
      });

      if (!deleted) {
        return res.status(404).json({ error: 'Pedido não encontrado' });
      }
      res.json({ success: true, message: 'Pedido excluído com sucesso' });
    } catch (err: any) {
      console.error('Error deleting order:', err);
      res.status(500).json({ error: 'Falha ao excluir pedido' });
    }
  });

  // --- SECTORS API (Auth temporarily disabled during development) ---
  app.get('/api/sectors', async (_req, res) => {
    try {
      await ensureSeeded();
      const sectorList = await db.select().from(sectors).orderBy(asc(sectors.id));
      res.json(sectorList);
    } catch (err: any) {
      console.error('Error fetching sectors:', err);
      res.status(500).json({ error: 'Falha ao carregar setores' });
    }
  });

  app.put('/api/sectors/:id', async (req, res) => {
    try {
      const id = parseInt(req.params.id, 10);
      if (Number.isNaN(id)) {
        return res.status(400).json({ error: 'ID de setor inválido' });
      }
      const { dailyCapacity, activeEmployeesCount, standardMinutesPerUnit } = req.body;

      const updated = await db.update(sectors)
        .set({
          dailyCapacity: Math.max(1, Number(dailyCapacity) || 1),
          activeEmployeesCount: Math.max(0, Number(activeEmployeesCount) || 0),
          standardMinutesPerUnit: String(Math.max(0.1, Number(standardMinutesPerUnit) || 0.1)),
        })
        .where(eq(sectors.id, id))
        .returning();

      if (!updated.length) {
        return res.status(404).json({ error: 'Setor não encontrado' });
      }
      res.json(updated[0]);
    } catch (err: any) {
      console.error('Error updating sector:', err);
      res.status(500).json({ error: 'Falha ao atualizar setor' });
    }
  });

  // --- EMPLOYEES API (Auth temporarily disabled during development) ---
  app.get('/api/employees', async (_req, res) => {
    try {
      await ensureSeeded();
      const empList = await db.select().from(employees).orderBy(asc(employees.name));
      res.json(empList);
    } catch (err: any) {
      console.error('Error fetching employees:', err);
      res.status(500).json({ error: 'Falha ao carregar colaboradores' });
    }
  });

  app.put('/api/employees/bulk', async (req, res) => {
    try {
      const { employees: incoming } = req.body;
      if (!Array.isArray(incoming)) {
        return res.status(400).json({ error: 'Lista de colaboradores inválida' });
      }

      const savedList = await db.transaction(async (tx) => {
        await tx.delete(employees);
        const results = [];
        for (const emp of incoming) {
          if (!emp.name?.trim()) continue;
          const inserted = await tx.insert(employees).values({
            name: emp.name.trim(),
            sectorKey: emp.sectorKey || 'COSTURA',
            role: emp.role?.trim() || 'Operador de Produção',
            shift: emp.shift || 'Integral',
            active: emp.active !== undefined ? Boolean(emp.active) : true,
            dailyCapacityEstimated: Math.max(1, Number(emp.dailyCapacityEstimated) || 80),
          }).returning();
          results.push(inserted[0]);
        }
        return results;
      });

      res.json(savedList);
    } catch (err: any) {
      console.error('Error saving employees:', err);
      res.status(500).json({ error: 'Falha ao salvar equipe de produção' });
    }
  });

  // --- VITE MIDDLEWARE ---
  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`PLANINP Server running on http://0.0.0.0:${PORT}`);
  });
}

startServer();
