import React, { useState } from 'react';
import {
  Calendar,
  Layers,
  Sparkles,
  ClipboardList,
  Sliders,
  FileBarChart2,
  Bell,
  Plus,
  Activity,
  AlertTriangle,
  Flame,
  CheckCircle2,
  Users,
  Shirt,
  Menu,
  X,
} from 'lucide-react';
import { AppNotification } from '../types.ts';
import { formatBrazilianDate } from '../utils/dateUtils.ts';
import planinpLogo from '../assets/images/planinp_dk_logo_1789331992329.jpg';

interface NavbarProps {
  activeTab: string;
  setActiveTab: (tab: string) => void;
  notifications: AppNotification[];
  onOpenNewOrderModal: () => void;
  systemDate: string;
  activeOrdersCount: number;
  overall60DaysOccupancy: number;
}

export const Navbar: React.FC<NavbarProps> = ({
  activeTab,
  setActiveTab,
  notifications,
  onOpenNewOrderModal,
  systemDate,
  activeOrdersCount,
  overall60DaysOccupancy,
}) => {
  const [showNotifications, setShowNotifications] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const dangerCount = notifications.filter((n) => n.severity === 'danger').length;

  const navItems = [
    { id: 'painel', label: 'Painel Principal', icon: Activity },
    { id: 'pedidos', label: 'Ordens & Etapas', icon: ClipboardList },
    { id: 'clientes', label: 'Base de Clientes', icon: Users },
    { id: 'produtos', label: 'Catálogo de Produtos', icon: Shirt },
    { id: 'calendario', label: 'Calendário 60 Dias', icon: Calendar },
    { id: 'planejamento', label: 'Planejamento & Heatmap', icon: Layers },
    { id: 'simulador', label: 'Simulador de Encaixe', icon: Sparkles },
    { id: 'capacidade', label: 'Capacidade & Equipe', icon: Sliders },
    { id: 'relatorios', label: 'Relatórios', icon: FileBarChart2 },
  ];

  const handleTabClick = (tabId: string) => {
    setActiveTab(tabId);
    setMobileMenuOpen(false);
    setShowNotifications(false);
  };

  return (
    <header className="sticky top-0 z-40 bg-slate-950 text-white border-b border-slate-800 shadow-md">
      {/* Main Top Bar */}
      <div className="max-w-7xl mx-auto px-3 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-16">
          {/* Brand & Logo */}
          <div className="flex items-center gap-2.5 sm:gap-3">
            <button
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
              className="lg:hidden p-2 text-slate-300 hover:text-white rounded-lg cursor-pointer min-h-[44px] min-w-[44px] flex items-center justify-center"
              aria-label="Abrir Menu"
            >
              {mobileMenuOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
            </button>

            <div className="relative w-10 h-10 sm:w-11 sm:h-11 rounded-xl overflow-hidden border border-slate-700 bg-slate-900 flex items-center justify-center shrink-0">
              <img
                src={planinpLogo}
                alt="Logo PLANINP - DK"
                className="w-full h-full object-cover"
                referrerPolicy="no-referrer"
              />
            </div>
            <div>
              <div className="flex items-center gap-1.5 sm:gap-2">
                <span className="font-extrabold text-sm sm:text-base tracking-tight text-white flex items-center gap-1">
                  PLANINP <span className="text-emerald-400">- DK</span>
                </span>
                <span className="hidden sm:inline-block px-1.5 py-0.5 text-[9px] font-extrabold rounded bg-emerald-500 text-slate-950 tracking-wider uppercase">
                  PCP Têxtil
                </span>
              </div>
              <p className="text-[10px] sm:text-[11px] text-slate-300 font-medium leading-tight hidden sm:block">
                <span className="text-emerald-400 font-bold">PLAN</span>ejamento{' '}
                <span className="text-emerald-400 font-bold">IN</span>teligente de{' '}
                <span className="text-emerald-400 font-bold">P</span>rodução
              </p>
            </div>
          </div>

          {/* Quick Metrics Bar (Desktop) */}
          <div className="hidden xl:flex items-center gap-3 text-xs">
            <div className="flex items-center gap-2 px-3 py-1.5 rounded-lg bg-slate-900 border border-slate-800">
              <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
              <span className="text-slate-400">Data Operacional:</span>
              <span className="font-semibold text-white">{formatBrazilianDate(systemDate)}</span>
            </div>

            <div className="flex items-center gap-2 px-3 py-1.5 rounded-lg bg-slate-900 border border-slate-800">
              <span className="text-slate-400">Ocupação 60D:</span>
              <span
                className={`font-bold ${
                  overall60DaysOccupancy >= 90
                    ? 'text-rose-400'
                    : overall60DaysOccupancy >= 70
                    ? 'text-amber-400'
                    : 'text-emerald-400'
                }`}
              >
                {overall60DaysOccupancy}%
              </span>
            </div>

            <div className="flex items-center gap-2 px-3 py-1.5 rounded-lg bg-slate-900 border border-slate-800">
              <span className="text-slate-400">Pedidos:</span>
              <span className="font-bold text-white">{activeOrdersCount}</span>
            </div>
          </div>

          {/* Right Action Center */}
          <div className="flex items-center gap-2 sm:gap-3">
            {/* Notifications Trigger */}
            <div className="relative">
              <button
                id="btn-notifications-trigger"
                onClick={() => setShowNotifications((prev) => !prev)}
                className="relative p-2 text-slate-300 hover:text-white hover:bg-slate-800 rounded-lg transition-colors border border-slate-800 min-h-[44px] min-w-[44px] flex items-center justify-center cursor-pointer"
                title="Notificações Operacionais"
              >
                <Bell className="w-4 h-4" />
                {notifications.length > 0 && (
                  <span
                    className={`absolute top-1.5 right-1.5 flex items-center justify-center min-w-4 h-4 px-1 rounded-full text-[10px] font-black ${
                      dangerCount > 0 ? 'bg-rose-500 text-white' : 'bg-emerald-400 text-slate-950'
                    }`}
                  >
                    {notifications.length}
                  </span>
                )}
              </button>

              {/* Click-outside backdrop + Notification Popover */}
              {showNotifications && (
                <>
                  <div
                    className="fixed inset-0 z-40"
                    onClick={() => setShowNotifications(false)}
                  />
                  <div className="absolute right-0 mt-2 w-80 sm:w-96 max-w-[calc(100vw-1.5rem)] bg-slate-900 border border-slate-700 rounded-xl shadow-2xl overflow-hidden z-50 text-xs">
                    <div className="p-3 bg-slate-950 border-b border-slate-800 flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <Bell className="w-4 h-4 text-emerald-400" />
                        <span className="font-bold text-white">Alertas Operacionais Automáticos</span>
                      </div>
                      <span className="text-[10px] font-semibold text-slate-400">
                        {notifications.length} ativo(s)
                      </span>
                    </div>

                    <div className="max-h-80 overflow-y-auto divide-y divide-slate-800/60 p-1">
                      {notifications.length === 0 ? (
                        <div className="p-6 text-center text-slate-400">
                          <CheckCircle2 className="w-8 h-8 text-emerald-400 mx-auto mb-2 opacity-80" />
                          <p className="font-medium text-slate-300">Nenhum gargalo detectado.</p>
                        </div>
                      ) : (
                        notifications.map((notif) => (
                          <div
                            key={notif.id}
                            className="p-3 hover:bg-slate-800/60 transition-colors rounded-lg flex items-start gap-2.5"
                          >
                            <div className="mt-0.5">
                              {notif.severity === 'danger' ? (
                                <Flame className="w-4 h-4 text-rose-500 shrink-0" />
                              ) : notif.severity === 'warning' ? (
                                <AlertTriangle className="w-4 h-4 text-amber-400 shrink-0" />
                              ) : (
                                <Activity className="w-4 h-4 text-emerald-400 shrink-0" />
                              )}
                            </div>
                            <div className="flex-1 min-w-0">
                              <p className="font-semibold text-white truncate">{notif.title}</p>
                              <p className="text-slate-300 text-[11px] mt-0.5 leading-snug">{notif.message}</p>
                              <span className="text-[10px] text-slate-500 mt-1 inline-block">
                                {notif.timestamp}
                              </span>
                            </div>
                          </div>
                        ))
                      )}
                    </div>
                  </div>
                </>
              )}
            </div>

            {/* Novo Pedido Button */}
            <button
              id="btn-novo-pedido-topo"
              onClick={onOpenNewOrderModal}
              className="px-3 sm:px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 active:bg-emerald-800 text-white font-bold text-xs flex items-center gap-1.5 transition-all shadow-xs cursor-pointer min-h-[44px]"
            >
              <Plus className="w-4 h-4" />
              <span className="hidden sm:inline">Novo Pedido</span>
            </button>
          </div>
        </div>
      </div>

      {/* Desktop Horizontal Navigation Tabs */}
      <div className="hidden lg:block bg-slate-900 border-t border-slate-800">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <nav className="flex space-x-1 overflow-x-auto py-1.5 scrollbar-none" aria-label="Tabs">
            {navItems.map((item) => {
              const Icon = item.icon;
              const isActive = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  id={`tab-${item.id}`}
                  onClick={() => handleTabClick(item.id)}
                  className={`flex items-center gap-2 px-3.5 py-2 rounded-lg font-semibold text-xs tracking-tight whitespace-nowrap transition-all cursor-pointer min-h-[40px] ${
                    isActive
                      ? 'bg-slate-800 text-emerald-400 shadow-xs border border-slate-700'
                      : 'text-slate-400 hover:text-white hover:bg-slate-800/50'
                  }`}
                >
                  <Icon className={`w-4 h-4 ${isActive ? 'text-emerald-400' : 'text-slate-500'}`} />
                  <span>{item.label}</span>
                </button>
              );
            })}
          </nav>
        </div>
      </div>

      {/* Mobile Drawer (When hamburger menu is open on phone/tablet) */}
      {mobileMenuOpen && (
        <div className="lg:hidden bg-slate-900 border-t border-slate-800 p-4 space-y-2 animate-in slide-in-from-top-2 duration-150">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            {navItems.map((item) => {
              const Icon = item.icon;
              const isActive = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  onClick={() => handleTabClick(item.id)}
                  className={`flex items-center gap-3 px-4 py-3 rounded-xl font-semibold text-sm transition-all cursor-pointer min-h-[48px] ${
                    isActive
                      ? 'bg-emerald-600 text-white shadow-xs'
                      : 'bg-slate-800/80 text-slate-300 hover:text-white hover:bg-slate-800'
                  }`}
                >
                  <Icon className="w-5 h-5 shrink-0" />
                  <span>{item.label}</span>
                </button>
              );
            })}
          </div>
        </div>
      )}
    </header>
  );
};
