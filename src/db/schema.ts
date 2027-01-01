import { pgTable, serial, text, integer, numeric, boolean, timestamp } from 'drizzle-orm/pg-core';
import { relations } from 'drizzle-orm';

// Users table (Firebase Auth linked)
export const users = pgTable('users', {
  id: serial('id').primaryKey(),
  uid: text('uid').notNull().unique(),
  email: text('email').notNull(),
  displayName: text('display_name'),
  photoUrl: text('photo_url'),
  role: text('role').default('operador').notNull(), // admin, gestor_pcp, operador
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

// Clients (Cadastro de Clientes com histórico de pedidos)
export const clients = pgTable('clients', {
  id: serial('id').primaryKey(),
  name: text('name').notNull(),
  tradeName: text('trade_name'),
  document: text('document'), // CPF ou CNPJ
  phone: text('phone').notNull(),
  email: text('email'),
  city: text('city'),
  notes: text('notes'),
  totalOrdersCount: integer('total_orders_count').default(0).notNull(),
  totalSpent: numeric('total_spent', { precision: 12, scale: 2 }).default('0').notNull(),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

// Products / Fichas Técnicas de Modelos
export const products = pgTable('products', {
  id: serial('id').primaryKey(),
  name: text('name').notNull(),
  itemType: text('item_type').notNull(),
  defaultFabric: text('default_fabric').notNull(),
  defaultTechnique: text('default_technique').notNull(),
  basePrice: numeric('base_price', { precision: 10, scale: 2 }).notNull(),
  productionMinutesPerUnit: numeric('production_minutes_per_unit', { precision: 6, scale: 2 }).default('4.5').notNull(),
  description: text('description'),
  active: boolean('active').default(true).notNull(),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

// Orders (Ordens de Produção)
export const orders = pgTable('orders', {
  id: serial('id').primaryKey(),
  orderNumber: text('order_number').notNull().unique(),
  clientId: integer('client_id').references(() => clients.id),
  clientName: text('client_name').notNull(),
  phone: text('phone'),
  seller: text('seller').notNull(),
  saleDate: text('sale_date').notNull(),
  promisedDeadline: text('promised_deadline').notNull(),
  limitDeadline: text('limit_deadline').notNull(),
  quantityPieces: integer('quantity_pieces').notNull(),
  itemType: text('item_type').notNull(),
  fabric: text('fabric').notNull(),
  technique: text('technique').notNull(),
  unitPrice: numeric('unit_price', { precision: 10, scale: 2 }).notNull(),
  totalValue: numeric('total_value', { precision: 12, scale: 2 }).notNull(),
  priority: text('priority').default('Normal').notNull(),
  status: text('status').default('Aguardando').notNull(),
  currentStage: text('current_stage').default('PAGO').notNull(),
  isPaid: boolean('is_paid').default(true).notNull(),
  scheduledDate: text('scheduled_date').notNull(),
  gridSizes: text('grid_sizes'), // JSON string: { "P": 10, "M": 30, ... }
  notes: text('notes'),
  responsiblePerson: text('responsible_person'),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

// Order Stages (Acompanhamento sequencial de marcações simples / Check)
export const orderStages = pgTable('order_stages', {
  id: serial('id').primaryKey(),
  orderId: integer('order_id').references(() => orders.id, { onDelete: 'cascade' }).notNull(),
  stageKey: text('stage_key').notNull(),
  stageName: text('stage_name').notNull(),
  sequence: integer('sequence').notNull(),
  isCompleted: boolean('is_completed').default(false).notNull(),
  completedAt: text('completed_at'),
  completedBy: text('completed_by'),
  notes: text('notes'),
});

// Sectors (Capacidade instalada por setor)
export const sectors = pgTable('sectors', {
  id: serial('id').primaryKey(),
  key: text('key').notNull().unique(),
  name: text('name').notNull(),
  dailyCapacity: integer('daily_capacity').notNull(),
  unit: text('unit').notNull(),
  standardMinutesPerUnit: numeric('standard_minutes_per_unit', { precision: 6, scale: 2 }).notNull(),
  activeEmployeesCount: integer('active_employees_count').notNull(),
  iconName: text('icon_name'),
});

// Employees (Operadores e Colaboradores)
export const employees = pgTable('employees', {
  id: serial('id').primaryKey(),
  name: text('name').notNull(),
  sectorKey: text('sector_key').notNull(),
  role: text('role').notNull(),
  shift: text('shift').notNull(),
  active: boolean('active').default(true).notNull(),
  dailyCapacityEstimated: integer('daily_capacity_estimated'),
});

// Relationships
export const clientsRelations = relations(clients, ({ many }) => ({
  orders: many(orders),
}));

export const ordersRelations = relations(orders, ({ one, many }) => ({
  client: one(clients, {
    fields: [orders.clientId],
    references: [clients.id],
  }),
  stages: many(orderStages),
}));

export const orderStagesRelations = relations(orderStages, ({ one }) => ({
  order: one(orders, {
    fields: [orderStages.orderId],
    references: [orders.id],
  }),
}));
