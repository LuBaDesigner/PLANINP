import React, { useState, useMemo, useEffect, useCallback } from 'react';
import {
  ProductionOrder,
  SectorCapacity,
  Employee,
  DayOccupancy,
  OrderStatus,
  ClientRecord,
  ProductRecord,
} from './types.ts';
import {
  loadOrders,
  saveOrders,
  loadSectors,
  saveSectors,
  loadEmployees,
  saveEmployees,
  exportFullBackupJson,
  importBackupJson,
  resetFactoryData,
} from './data/storage.ts';
import { calculate60DaysOccupancy } from './utils/productionEngine.ts';
import { generateNotifications } from './utils/notificationsEngine.ts';
import { getTodayStr } from './utils/dateUtils.ts';
import { api } from './services/api.ts';

import { Navbar } from './components/Navbar.tsx';
import { Dashboard } from './components/Dashboard.tsx';
import { CalendarView } from './components/CalendarView.tsx';
import { PlanningView } from './components/PlanningView.tsx';
import { SimulatorView } from './components/SimulatorView.tsx';
import { OrdersView } from './components/OrdersView.tsx';
import { SettingsView } from './components/SettingsView.tsx';
import { ReportsView } from './components/ReportsView.tsx';
import { ClientsView } from './components/ClientsView.tsx';
import { ProductsView } from './components/ProductsView.tsx';
import { OrderFormModal, SimulationPrefill } from './components/OrderFormModal.tsx';
import { OrderTimelineModal } from './components/OrderTimelineModal.tsx';
import { ProductionStagesModal } from './components/ProductionStagesModal.tsx';
import {
  Activity,
  ClipboardList,
  Users,
  Plus,
  Shirt,
  AlertTriangle,
  X,
  Loader2,
} from 'lucide-react';

export default function App() {
  // 1. Estados da Aplicação (Carregados via REST API do PostgreSQL)
  const [orders, setOrders] = useState<ProductionOrder[]>(() => loadOrders());
  const [sectors, setSectors] = useState<SectorCapacity[]>(() => loadSectors());
  const [employees, setEmployees] = useState<Employee[]>(() => loadEmployees());
  const [clients, setClients] = useState<ClientRecord[]>([]);
  const [products, setProducts] = useState<ProductRecord[]>([]);
  const [systemDate] = useState<string>(() => getTodayStr());
  const [actionError, setActionError] = useState<string | null>(null);
  const [dataLoading, setDataLoading] = useState(false);

  // 2. Navegação entre Módulos
  const [activeTab, setActiveTab] = useState<string>('painel');
  const [orderListFilter, setOrderListFilter] = useState<string | undefined>(undefined);
  const [selectedCalendarDate, setSelectedCalendarDate] = useState<string | null>(null);

  // 3. Modais
  const [isNewOrderModalOpen, setIsNewOrderModalOpen] = useState(false);
  const [initialDateForOrder, setInitialDateForOrder] = useState<string | undefined>(undefined);
  const [initialClientForOrder, setInitialClientForOrder] = useState<ClientRecord | null>(null);
  const [simulationPrefill, setSimulationPrefill] = useState<SimulationPrefill | null>(null);
  const [timelineOrder, setTimelineOrder] = useState<ProductionOrder | null>(null);
  const [stagesModalOrder, setStagesModalOrder] = useState<ProductionOrder | null>(null);

  // Load data from Backend PostgreSQL
  const fetchData = useCallback(async () => {
    setDataLoading(true);
    try {
      const [fetchedOrders, fetchedClients, fetchedProducts, fetchedSectors, fetchedEmployees] =
        await Promise.all([
          api.getOrders(),
          api.getClients(),
          api.getProducts(),
          api.getSectors().catch(() => []),
          api.getEmployees().catch(() => []),
        ]);

      setOrders(fetchedOrders);
      saveOrders(fetchedOrders);
      setClients(fetchedClients);
      setProducts(fetchedProducts);

      if (fetchedSectors.length > 0) {
        setSectors(fetchedSectors);
        saveSectors(fetchedSectors);
      }
      if (fetchedEmployees.length > 0) {
        setEmployees(fetchedEmployees);
        saveEmployees(fetchedEmployees);
      }
    } catch (err: any) {
      console.error('Erro ao buscar dados do servidor:', err);
      setActionError(err?.message || 'Não foi possível sincronizar os dados com o servidor.');
    } finally {
      setDataLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  // 4. Motor de Ocupação de 60 Dias
  const occupancy60Days = useMemo<DayOccupancy[]>(() => {
    return calculate60DaysOccupancy(systemDate, orders, sectors, employees);
  }, [orders, sectors, employees, systemDate]);

  // 5. Motor de Notificações e Alertas Automáticos
  const alerts = useMemo(() => {
    return generateNotifications(orders, occupancy60Days, employees, sectors, systemDate);
  }, [orders, occupancy60Days, employees, sectors, systemDate]);

  // Métricas rápidas para o Navbar
  const activeOrders = useMemo(() => {
    return orders.filter((o) => o.status !== OrderStatus.CONCLUIDO);
  }, [orders]);

  const averageOccupancyPercent = useMemo(() => {
    const workDays = occupancy60Days.filter((d) => {
      const isSun = new Date(d.date + 'T00:00:00').getDay() === 0;
      return !isSun;
    });
    if (workDays.length === 0) return 0;
    return Math.round(workDays.reduce((acc, d) => acc + d.overallPercentage, 0) / workDays.length);
  }, [occupancy60Days]);

  // Handlers de Pedidos com Backend PostgreSQL
  const handleSaveOrder = async (orderPayload: any) => {
    setActionError(null);
    const created = await api.createOrder(orderPayload);
    const updated = [created, ...orders.filter((o) => o.id !== created.id)];
    setOrders(updated);
    saveOrders(updated);
    fetchData(); // refresh clients spend & count
  };

  const handleUpdateOrder = (updatedOrder: ProductionOrder) => {
    const updated = orders.map((o) => (o.id === updatedOrder.id ? updatedOrder : o));
    setOrders(updated);
    saveOrders(updated);
    if (timelineOrder && timelineOrder.id === updatedOrder.id) {
      setTimelineOrder(updatedOrder);
    }
    if (stagesModalOrder && stagesModalOrder.id === updatedOrder.id) {
      setStagesModalOrder(updatedOrder);
    }
  };

  // "Avançou? Check" - Ação rápida de avanço de etapa pelo encarregado
  const handleAdvanceStage = async (order: ProductionOrder) => {
    setActionError(null);
    try {
      const updated = await api.advanceStage(order.id, order.responsiblePerson || 'Carlos Silva (PCP)');
      handleUpdateOrder(updated);
    } catch (err: any) {
      setActionError(err?.message || 'Erro ao avançar etapa de produção.');
    }
  };

  const handleDeleteOrder = async (orderId: string) => {
    setActionError(null);
    try {
      await api.deleteOrder(orderId);
      const updated = orders.filter((o) => o.id !== orderId);
      setOrders(updated);
      saveOrders(updated);
      fetchData();
    } catch (err: any) {
      setActionError(err?.message || 'Erro ao excluir pedido.');
    }
  };

  const handleUpdateOrderStatus = async (orderId: string, newStatus: OrderStatus) => {
    setActionError(null);
    const prevOrders = orders;
    const optimistic = orders.map((o) =>
      o.id === orderId ? { ...o, status: newStatus, updatedAt: new Date().toISOString() } : o
    );
    setOrders(optimistic);
    saveOrders(optimistic);

    try {
      const persisted = await api.updateOrder(orderId, { status: newStatus });
      handleUpdateOrder(persisted);
    } catch (err: any) {
      setOrders(prevOrders);
      saveOrders(prevOrders);
      setActionError(err?.message || 'Erro ao atualizar status do pedido.');
    }
  };

  // Handlers de Setores & Funcionários (Persistidos no PostgreSQL)
  const handleSaveSectors = async (newSectors: SectorCapacity[]) => {
    const saved = await api.saveSectors(newSectors);
    setSectors(saved);
    saveSectors(saved);
  };

  const handleSaveEmployees = async (newEmployees: Employee[]) => {
    const saved = await api.saveEmployees(newEmployees);
    setEmployees(saved);
    saveEmployees(saved);
  };

  // Handlers de Backup e Dados
  const handleExportBackup = () => {
    const jsonStr = exportFullBackupJson();
    const blob = new Blob([jsonStr], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `backup-producao-dk-${systemDate}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleImportBackup = (jsonStr: string) => {
    const success = importBackupJson(jsonStr);
    if (success) {
      setOrders(loadOrders());
      setSectors(loadSectors());
      setEmployees(loadEmployees());
    }
    return success;
  };

  const handleResetFactory = () => {
    resetFactoryData();
    setOrders([]);
    setSectors(loadSectors());
    setEmployees(loadEmployees());
  };

  // Navegação contextual
  const handleNavigateToOrdersWithFilter = (filterStatus?: string) => {
    setOrderListFilter(filterStatus);
    setActiveTab('pedidos');
  };

  const handleNavigateToCalendarDate = (dateStr?: string) => {
    if (dateStr) {
      setSelectedCalendarDate(dateStr);
    }
    setActiveTab('calendario');
  };

  const handleOpenNewOrderForDate = (dateStr: string) => {
    setSimulationPrefill(null);
    setInitialClientForOrder(null);
    setInitialDateForOrder(dateStr);
    setIsNewOrderModalOpen(true);
  };

  const handleSelectClientForNewOrder = (client: ClientRecord) => {
    setSimulationPrefill(null);
    setInitialDateForOrder(undefined);
    setInitialClientForOrder(client);
    setIsNewOrderModalOpen(true);
  };

  const handleConvertSimulationToOrder = (prefill: SimulationPrefill) => {
    setInitialClientForOrder(null);
    setInitialDateForOrder(prefill.scheduledDate);
    setSimulationPrefill(prefill);
    setIsNewOrderModalOpen(true);
  };

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col font-sans text-slate-900 antialiased selection:bg-emerald-500 selection:text-white pb-20 lg:pb-0">
      {/* Barra de Navegação Superior Oficial DK */}
      <Navbar
        activeTab={activeTab}
        setActiveTab={(tab) => {
          setOrderListFilter(undefined);
          setActiveTab(tab);
        }}
        notifications={alerts}
        onOpenNewOrderModal={() => {
          setSimulationPrefill(null);
          setInitialDateForOrder(undefined);
          setInitialClientForOrder(null);
          setIsNewOrderModalOpen(true);
        }}
        systemDate={systemDate}
        activeOrdersCount={activeOrders.length}
        overall60DaysOccupancy={averageOccupancyPercent}
      />

      {/* Área de Conteúdo Central com Roteamento por Abas */}
      <main className="flex-1 max-w-7xl w-full mx-auto p-3 sm:p-6 md:p-8 space-y-4">
        {actionError && (
          <div className="p-3.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 text-xs font-semibold flex items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <AlertTriangle className="w-4 h-4 text-rose-600 shrink-0" />
              <span>{actionError}</span>
            </div>
            <button
              onClick={() => setActionError(null)}
              className="p-1 text-rose-600 hover:text-rose-800 cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        )}

        {dataLoading && orders.length === 0 ? (
          <div className="bg-white rounded-2xl border border-slate-200 p-12 text-center text-slate-500 flex flex-col items-center gap-3">
            <Loader2 className="w-6 h-6 animate-spin text-emerald-600" />
            <span className="text-sm font-semibold">Sincronizando dados fabris com o PostgreSQL...</span>
          </div>
        ) : (
          <>
            {activeTab === 'painel' && (
              <Dashboard
                orders={orders}
                occupancy60Days={occupancy60Days}
                sectors={sectors}
                employees={employees}
                systemDate={systemDate}
                onNavigateToCalendar={() => handleNavigateToCalendarDate()}
                onNavigateToSimulator={() => setActiveTab('simulador')}
                onNavigateToOrders={handleNavigateToOrdersWithFilter}
                onNavigateToReports={() => setActiveTab('relatorios')}
                onSelectDayDetails={(day) => handleNavigateToCalendarDate(day.date)}
              />
            )}

            {activeTab === 'pedidos' && (
              <OrdersView
                orders={orders}
                onOpenNewOrderModal={() => {
                  setSimulationPrefill(null);
                  setInitialDateForOrder(undefined);
                  setInitialClientForOrder(null);
                  setIsNewOrderModalOpen(true);
                }}
                onOpenTimelineModal={(order) => setTimelineOrder(order)}
                onOpenStagesModal={(order) => setStagesModalOrder(order)}
                onAdvanceStage={handleAdvanceStage}
                onDeleteOrder={handleDeleteOrder}
                onUpdateOrderStatus={handleUpdateOrderStatus}
                systemDate={systemDate}
                initialStatusFilter={orderListFilter}
              />
            )}

            {activeTab === 'clientes' && (
              <ClientsView
                clients={clients}
                onRefreshClients={fetchData}
                onSelectClientForNewOrder={handleSelectClientForNewOrder}
              />
            )}

            {activeTab === 'produtos' && (
              <ProductsView
                products={products}
                onRefreshProducts={fetchData}
              />
            )}

            {activeTab === 'calendario' && (
              <CalendarView
                occupancy60Days={occupancy60Days}
                systemDate={systemDate}
                selectedDate={selectedCalendarDate}
                onOpenOrderTimeline={(order) => setStagesModalOrder(order)}
                onOpenNewOrderForDate={handleOpenNewOrderForDate}
              />
            )}

            {activeTab === 'planejamento' && (
              <PlanningView
                occupancy60Days={occupancy60Days}
                sectors={sectors}
                employees={employees}
                orders={orders}
                systemDate={systemDate}
                onSelectDay={(day) => handleNavigateToCalendarDate(day.date)}
              />
            )}

            {activeTab === 'simulador' && (
              <SimulatorView
                occupancy60Days={occupancy60Days}
                sectors={sectors}
                systemDate={systemDate}
                onConvertSimulationToOrder={handleConvertSimulationToOrder}
              />
            )}

            {activeTab === 'capacidade' && (
              <SettingsView
                sectors={sectors}
                employees={employees}
                onSaveSectors={handleSaveSectors}
                onSaveEmployees={handleSaveEmployees}
                onExportBackup={handleExportBackup}
                onImportBackup={handleImportBackup}
                onResetFactoryData={handleResetFactory}
              />
            )}

            {activeTab === 'relatorios' && (
              <ReportsView
                orders={orders}
                occupancy60Days={occupancy60Days}
                sectors={sectors}
                employees={employees}
                systemDate={systemDate}
                onOpenTimelineModal={(order) => setStagesModalOrder(order)}
                onNavigateToCalendar={handleNavigateToCalendarDate}
              />
            )}
          </>
        )}
      </main>

      {/* Mobile Bottom Navigation Bar (< lg screens) for Operators and Floor Managers */}
      <nav className="lg:hidden fixed bottom-0 left-0 right-0 z-40 bg-white/95 backdrop-blur-md border-t border-slate-200 px-3 py-1 flex items-center justify-around shadow-lg">
        <button
          onClick={() => setActiveTab('painel')}
          className={`flex flex-col items-center py-1.5 px-2 rounded-lg text-[10px] font-bold cursor-pointer min-h-[44px] justify-center ${
            activeTab === 'painel' ? 'text-emerald-600' : 'text-slate-500 hover:text-slate-900'
          }`}
        >
          <Activity className="w-5 h-5 mb-0.5" />
          <span>Painel</span>
        </button>

        <button
          onClick={() => setActiveTab('pedidos')}
          className={`flex flex-col items-center py-1.5 px-2 rounded-lg text-[10px] font-bold cursor-pointer min-h-[44px] justify-center ${
            activeTab === 'pedidos' ? 'text-emerald-600' : 'text-slate-500 hover:text-slate-900'
          }`}
        >
          <ClipboardList className="w-5 h-5 mb-0.5" />
          <span>Pedidos</span>
        </button>

        {/* Big Middle Button: Novo Pedido */}
        <button
          onClick={() => {
            setSimulationPrefill(null);
            setInitialDateForOrder(undefined);
            setInitialClientForOrder(null);
            setIsNewOrderModalOpen(true);
          }}
          className="flex flex-col items-center -mt-4 bg-emerald-600 hover:bg-emerald-700 text-white p-2.5 rounded-full shadow-lg cursor-pointer min-h-[48px] min-w-[48px] justify-center"
          aria-label="Novo Pedido"
        >
          <Plus className="w-6 h-6 stroke-[2.5]" />
        </button>

        <button
          onClick={() => setActiveTab('clientes')}
          className={`flex flex-col items-center py-1.5 px-2 rounded-lg text-[10px] font-bold cursor-pointer min-h-[44px] justify-center ${
            activeTab === 'clientes' ? 'text-emerald-600' : 'text-slate-500 hover:text-slate-900'
          }`}
        >
          <Users className="w-5 h-5 mb-0.5" />
          <span>Clientes</span>
        </button>

        <button
          onClick={() => setActiveTab('produtos')}
          className={`flex flex-col items-center py-1.5 px-2 rounded-lg text-[10px] font-bold cursor-pointer min-h-[44px] justify-center ${
            activeTab === 'produtos' ? 'text-emerald-600' : 'text-slate-500 hover:text-slate-900'
          }`}
        >
          <Shirt className="w-5 h-5 mb-0.5" />
          <span>Produtos</span>
        </button>
      </nav>

      {/* Modal de Cadastro de Pedido com Sugestão Inteligente e Agendamento Unificado */}
      <OrderFormModal
        isOpen={isNewOrderModalOpen}
        onClose={() => {
          setIsNewOrderModalOpen(false);
          setInitialDateForOrder(undefined);
          setInitialClientForOrder(null);
          setSimulationPrefill(null);
        }}
        onSaveOrder={handleSaveOrder}
        currentOccupancy={occupancy60Days}
        sectors={sectors}
        systemDate={systemDate}
        initialScheduledDate={initialDateForOrder}
        existingOrdersCount={orders.length}
        existingOrderNumbers={orders.map((o) => o.orderNumber)}
        clients={clients}
        products={products}
        initialClient={initialClientForOrder}
        initialSimulationData={simulationPrefill}
      />

      {/* Modal de Linha do Tempo da Produção */}
      <OrderTimelineModal
        order={timelineOrder}
        onClose={() => setTimelineOrder(null)}
        onUpdateOrder={handleUpdateOrder}
        employees={employees}
      />

      {/* Modal de Acompanhamento Sequencial de Etapas Fabris ("Avançou? Check") */}
      <ProductionStagesModal
        order={stagesModalOrder}
        onClose={() => setStagesModalOrder(null)}
        onOrderUpdated={handleUpdateOrder}
      />
    </div>
  );
}
