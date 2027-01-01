import React, { useState } from 'react';
import { ClientRecord, ProductionOrder } from '../types.ts';
import { api } from '../services/api.ts';
import {
  Users,
  Search,
  Plus,
  Phone,
  Mail,
  MapPin,
  FileText,
  ShoppingBag,
  DollarSign,
  X,
  Edit2,
  Trash2,
  MessageCircle,
  AlertTriangle,
} from 'lucide-react';
import { formatBrazilianDate } from '../utils/dateUtils.ts';

interface ClientsViewProps {
  clients: ClientRecord[];
  onRefreshClients: () => void;
  onSelectClientForNewOrder?: (client: ClientRecord) => void;
}

export const ClientsView: React.FC<ClientsViewProps> = ({
  clients,
  onRefreshClients,
  onSelectClientForNewOrder,
}) => {
  const [searchTerm, setSearchTerm] = useState('');
  const [isFormModalOpen, setIsFormModalOpen] = useState(false);
  const [editingClient, setEditingClient] = useState<ClientRecord | null>(null);

  // Form State
  const [name, setName] = useState('');
  const [tradeName, setTradeName] = useState('');
  const [document, setDocument] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [city, setCity] = useState('');
  const [notes, setNotes] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<number | null>(null);
  const [deletingId, setDeletingId] = useState<number | null>(null);

  // Client History Drawer
  const [selectedClientForHistory, setSelectedClientForHistory] = useState<ClientRecord | null>(null);
  const [clientOrders, setClientOrders] = useState<ProductionOrder[]>([]);
  const [loadingOrders, setLoadingOrders] = useState(false);

  const filteredClients = clients.filter((c) => {
    const term = searchTerm.toLowerCase();
    return (
      c.name.toLowerCase().includes(term) ||
      (c.tradeName && c.tradeName.toLowerCase().includes(term)) ||
      c.phone.includes(term) ||
      (c.document && c.document.includes(term)) ||
      (c.city && c.city.toLowerCase().includes(term))
    );
  });

  const handleOpenAddModal = () => {
    setEditingClient(null);
    setName('');
    setTradeName('');
    setDocument('');
    setPhone('');
    setEmail('');
    setCity('');
    setNotes('');
    setFormError(null);
    setIsFormModalOpen(true);
  };

  const handleOpenEditModal = (client: ClientRecord) => {
    setEditingClient(client);
    setName(client.name);
    setTradeName(client.tradeName || '');
    setDocument(client.document || '');
    setPhone(client.phone);
    setEmail(client.email || '');
    setCity(client.city || '');
    setNotes(client.notes || '');
    setFormError(null);
    setIsFormModalOpen(true);
  };

  const handleSaveClient = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);
    if (!name.trim() || !phone.trim()) {
      setFormError('Nome e Telefone são campos obrigatórios.');
      return;
    }

    setSubmitting(true);
    try {
      if (editingClient) {
        await api.updateClient(editingClient.id, {
          name: name.trim(),
          tradeName: tradeName.trim() || undefined,
          document: document.trim() || undefined,
          phone: phone.trim(),
          email: email.trim() || undefined,
          city: city.trim() || undefined,
          notes: notes.trim() || undefined,
        });
      } else {
        await api.createClient({
          name: name.trim(),
          tradeName: tradeName.trim() || undefined,
          document: document.trim() || undefined,
          phone: phone.trim(),
          email: email.trim() || undefined,
          city: city.trim() || undefined,
          notes: notes.trim() || undefined,
        });
      }
      setIsFormModalOpen(false);
      onRefreshClients();
    } catch (err: any) {
      setFormError(err?.message || 'Erro ao salvar cliente.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleDeleteClient = async (client: ClientRecord) => {
    if (deletingId === client.id) return;
    setActionError(null);
    setDeletingId(client.id);
    try {
      await api.deleteClient(client.id);
      setConfirmDeleteId(null);
      onRefreshClients();
      if (selectedClientForHistory?.id === client.id) {
        setSelectedClientForHistory(null);
      }
    } catch (err: any) {
      setActionError(err?.message || 'Erro ao excluir cliente.');
    } finally {
      setDeletingId(null);
    }
  };

  const handleOpenHistory = async (client: ClientRecord) => {
    setSelectedClientForHistory(client);
    setLoadingOrders(true);
    try {
      const orders = await api.getClientOrders(client.id);
      setClientOrders(orders);
    } catch (err) {
      console.error(err);
      setClientOrders([]);
    } finally {
      setLoadingOrders(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Top Bar */}
      <div className="bg-white rounded-2xl p-4 sm:p-6 border border-slate-200/80 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 text-slate-900 font-bold text-xl sm:text-2xl">
            <Users className="w-6 h-6 text-emerald-600" />
            <h1>Base de Clientes</h1>
          </div>
          <p className="text-xs sm:text-sm text-slate-500 mt-1">
            Cadastro relacional no PostgreSQL com histórico de pedidos anteriores e faturamento acumulado.
          </p>
        </div>

        <button
          id="btn-add-client"
          onClick={handleOpenAddModal}
          className="inline-flex items-center justify-center gap-2 px-4 py-2.5 bg-emerald-600 hover:bg-emerald-700 active:bg-emerald-800 text-white text-sm font-semibold rounded-xl shadow-xs transition-colors cursor-pointer min-h-[44px]"
        >
          <Plus className="w-4 h-4" />
          <span>Cadastrar Cliente</span>
        </button>
      </div>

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

      {/* Search Input */}
      <div className="relative">
        <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
        <input
          id="search-clients-input"
          type="text"
          placeholder="Buscar por nome, razão social, telefone, CPF/CNPJ ou cidade..."
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
          className="w-full pl-10 pr-4 py-3 bg-white border border-slate-200 rounded-xl text-sm text-slate-800 placeholder-slate-400 focus:outline-hidden focus:ring-2 focus:ring-emerald-500 focus:border-transparent min-h-[44px] shadow-2xs"
        />
      </div>

      {/* Clients Grid / Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
        {filteredClients.map((client) => {
          const rawPhone = client.phone.replace(/\D/g, '');
          const waUrl = rawPhone ? `https://wa.me/55${rawPhone}` : null;
          const isConfirmingDelete = confirmDeleteId === client.id;

          return (
            <div
              key={client.id}
              className="bg-white rounded-2xl border border-slate-200/80 p-5 shadow-xs hover:shadow-md transition-shadow flex flex-col justify-between"
            >
              <div>
                {/* Header Card */}
                <div className="flex items-start justify-between gap-2 pb-3 border-b border-slate-100">
                  <div className="min-w-0">
                    <h3 className="font-bold text-slate-900 text-base truncate">{client.name}</h3>
                    {client.tradeName && (
                      <p className="text-xs text-slate-500 truncate mt-0.5">{client.tradeName}</p>
                    )}
                  </div>
                  <div className="flex items-center gap-1 shrink-0">
                    <button
                      onClick={() => handleOpenEditModal(client)}
                      className="p-2 text-slate-400 hover:text-slate-700 hover:bg-slate-100 rounded-lg transition-colors cursor-pointer min-h-[44px] min-w-[44px] flex items-center justify-center"
                      title="Editar cadastro"
                    >
                      <Edit2 className="w-4 h-4" />
                    </button>

                    {isConfirmingDelete ? (
                      <div className="flex items-center gap-1 bg-rose-50 border border-rose-200 rounded-lg px-1.5 py-0.5">
                        <button
                          type="button"
                          onClick={() => handleDeleteClient(client)}
                          disabled={deletingId === client.id}
                          className="px-2 py-1 bg-rose-600 hover:bg-rose-700 text-white text-[11px] font-bold rounded cursor-pointer min-h-[34px] disabled:opacity-50"
                        >
                          {deletingId === client.id ? '...' : 'Excluir'}
                        </button>
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteId(null)}
                          className="p-1 text-slate-500 hover:text-slate-800 cursor-pointer min-h-[34px]"
                          title="Cancelar"
                        >
                          <X className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    ) : (
                      <button
                        onClick={() => setConfirmDeleteId(client.id)}
                        className="p-2 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition-colors cursor-pointer min-h-[44px] min-w-[44px] flex items-center justify-center"
                        title="Excluir cliente"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    )}
                  </div>
                </div>

                {/* Client Info Details */}
                <div className="mt-3 space-y-2 text-xs text-slate-600">
                  <div className="flex items-center gap-2">
                    <Phone className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                    <span className="font-mono">{client.phone}</span>
                    {waUrl && (
                      <a
                        href={waUrl}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-1 text-emerald-600 hover:text-emerald-700 font-medium ml-1"
                        title="Abrir no WhatsApp"
                      >
                        <MessageCircle className="w-3.5 h-3.5" />
                        <span>WhatsApp</span>
                      </a>
                    )}
                  </div>

                  {client.document && (
                    <div className="flex items-center gap-2">
                      <FileText className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                      <span>{client.document}</span>
                    </div>
                  )}

                  {client.city && (
                    <div className="flex items-center gap-2">
                      <MapPin className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                      <span>{client.city}</span>
                    </div>
                  )}

                  {client.email && (
                    <div className="flex items-center gap-2 truncate">
                      <Mail className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                      <span className="truncate">{client.email}</span>
                    </div>
                  )}
                </div>

                {/* Metrics: Orders count & Total Spent */}
                <div className="mt-4 pt-3 border-t border-slate-100 grid grid-cols-2 gap-2 bg-slate-50 p-2.5 rounded-xl">
                  <div>
                    <span className="text-[11px] text-slate-500 block">Total de Pedidos</span>
                    <span className="text-sm font-bold text-slate-800 flex items-center gap-1 mt-0.5">
                      <ShoppingBag className="w-3.5 h-3.5 text-blue-600" />
                      {client.totalOrdersCount} pedido(s)
                    </span>
                  </div>
                  <div>
                    <span className="text-[11px] text-slate-500 block">Faturamento Total</span>
                    <span className="text-sm font-bold text-emerald-700 flex items-center gap-1 mt-0.5">
                      <DollarSign className="w-3.5 h-3.5 text-emerald-600" />
                      R$ {Number(client.totalSpent || 0).toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
                    </span>
                  </div>
                </div>
              </div>

              {/* Action Buttons */}
              <div className="mt-4 pt-3 border-t border-slate-100 flex items-center gap-2">
                <button
                  onClick={() => handleOpenHistory(client)}
                  className="flex-1 py-2.5 px-3 bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-semibold rounded-xl transition-colors flex items-center justify-center gap-1 cursor-pointer min-h-[44px]"
                >
                  <ShoppingBag className="w-3.5 h-3.5" />
                  <span>Histórico de Pedidos</span>
                </button>

                {onSelectClientForNewOrder && (
                  <button
                    onClick={() => onSelectClientForNewOrder(client)}
                    className="py-2.5 px-3 bg-emerald-50 hover:bg-emerald-100 text-emerald-700 text-xs font-semibold rounded-xl transition-colors flex items-center justify-center gap-1 cursor-pointer min-h-[44px]"
                    title="Iniciar novo pedido para este cliente"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>Novo Pedido</span>
                  </button>
                )}
              </div>
            </div>
          );
        })}
      </div>

      {filteredClients.length === 0 && (
        <div className="bg-white rounded-2xl border border-slate-200 p-12 text-center">
          <Users className="w-12 h-12 text-slate-300 mx-auto mb-3" />
          <h3 className="text-base font-semibold text-slate-800">Nenhum cliente encontrado</h3>
          <p className="text-xs text-slate-500 max-w-md mx-auto mt-1">
            Cadastre os clientes recorrentes para manter histórico de pedidos, grade de tamanhos anteriores e faturamento acumulado.
          </p>
          <button
            onClick={handleOpenAddModal}
            className="mt-4 inline-flex items-center gap-2 px-4 py-2.5 bg-emerald-600 text-white text-xs font-semibold rounded-xl cursor-pointer min-h-[44px]"
          >
            <Plus className="w-4 h-4" />
            <span>Cadastrar Primeiro Cliente</span>
          </button>
        </div>
      )}

      {/* Modal Adicionar / Editar Cliente */}
      {isFormModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-slate-900/60 backdrop-blur-xs">
          <div className="bg-white w-full max-w-lg rounded-2xl shadow-xl border border-slate-200 overflow-hidden max-h-[92vh] flex flex-col">
            <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between shrink-0">
              <h2 className="font-bold text-slate-900 text-base">
                {editingClient ? 'Editar Cadastro de Cliente' : 'Novo Cliente'}
              </h2>
              <button
                onClick={() => setIsFormModalOpen(false)}
                className="p-2 text-slate-400 hover:text-slate-600 rounded-lg cursor-pointer min-h-[44px] min-w-[44px] flex items-center justify-center"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveClient} className="p-5 space-y-4 overflow-y-auto flex-1">
              {formError && (
                <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 text-xs font-semibold flex items-center gap-2">
                  <AlertTriangle className="w-4 h-4 text-rose-600 shrink-0" />
                  <span>{formError}</span>
                </div>
              )}

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Nome do Cliente / Razão Social *
                </label>
                <input
                  type="text"
                  required
                  placeholder="Ex: Academia Performance Pro"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="w-full px-3 py-2.5 border border-slate-200 rounded-xl text-sm focus:ring-2 focus:ring-emerald-500 focus:outline-hidden min-h-[44px]"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Nome Fantasia</label>
                  <input
                    type="text"
                    placeholder="Ex: Iron Fitness"
                    value={tradeName}
                    onChange={(e) => setTradeName(e.target.value)}
                    className="w-full px-3 py-2.5 border border-slate-200 rounded-xl text-sm focus:ring-2 focus:ring-emerald-500 focus:outline-hidden min-h-[44px]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">CPF ou CNPJ</label>
                  <input
                    type="text"
                    placeholder="00.000.000/0001-00"
                    value={document}
                    onChange={(e) => setDocument(e.target.value)}
                    className="w-full px-3 py-2.5 border border-slate-200 rounded-xl text-sm focus:ring-2 focus:ring-emerald-500 focus:outline-hidden min-h-[44px]"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Telefone / WhatsApp *</label>
                  <input
                    type="text"
                    required
                    placeholder="(11) 98765-4321"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    className="w-full px-3 py-2.5 border border-slate-200 rounded-xl text-sm focus:ring-2 focus:ring-emerald-500 focus:outline-hidden min-h-[44px]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Cidade / UF</label>
                  <input
                    type="text"
                    placeholder="São Paulo - SP"
                    value={city}
                    onChange={(e) => setCity(e.target.value)}
                    className="w-full px-3 py-2.5 border border-slate-200 rounded-xl text-sm focus:ring-2 focus:ring-emerald-500 focus:outline-hidden min-h-[44px]"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">E-mail de Contato</label>
                <input
                  type="email"
                  placeholder="compras@cliente.com.br"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full px-3 py-2.5 border border-slate-200 rounded-xl text-sm focus:ring-2 focus:ring-emerald-500 focus:outline-hidden min-h-[44px]"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Observações Internas</label>
                <textarea
                  rows={2}
                  placeholder="Preferências de tecidos, prazos recorrentes, detalhes de entrega..."
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  className="w-full px-3 py-2 border border-slate-200 rounded-xl text-sm focus:ring-2 focus:ring-emerald-500 focus:outline-hidden"
                />
              </div>

              <div className="pt-3 border-t border-slate-100 flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setIsFormModalOpen(false)}
                  className="px-4 py-2.5 text-xs font-semibold text-slate-600 hover:bg-slate-100 rounded-xl cursor-pointer min-h-[44px]"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="px-5 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold rounded-xl shadow-xs cursor-pointer min-h-[44px] disabled:opacity-50"
                >
                  {submitting ? 'Salvando...' : editingClient ? 'Atualizar Cliente' : 'Cadastrar Cliente'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Client Orders History Drawer / Modal */}
      {selectedClientForHistory && (
        <div className="fixed inset-0 z-50 flex items-center justify-end bg-slate-900/60 backdrop-blur-xs">
          <div className="bg-white w-full max-w-xl h-full shadow-2xl flex flex-col overflow-hidden animate-in slide-in-from-right duration-200">
            {/* Drawer Header */}
            <div className="p-5 border-b border-slate-200 bg-slate-900 text-white flex items-center justify-between">
              <div>
                <div className="flex items-center gap-2">
                  <ShoppingBag className="w-5 h-5 text-emerald-400" />
                  <h2 className="font-bold text-base">{selectedClientForHistory.name}</h2>
                </div>
                <p className="text-xs text-slate-300 mt-1">
                  Histórico completo de pedidos anteriores salvos no PostgreSQL
                </p>
              </div>
              <button
                onClick={() => setSelectedClientForHistory(null)}
                className="p-2 text-slate-300 hover:text-white rounded-lg cursor-pointer min-h-[44px] min-w-[44px] flex items-center justify-center"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Drawer Content */}
            <div className="flex-1 overflow-y-auto p-5 space-y-4">
              {loadingOrders ? (
                <div className="py-12 text-center text-slate-400 text-sm">Carregando pedidos do banco...</div>
              ) : clientOrders.length === 0 ? (
                <div className="py-12 text-center text-slate-400 text-sm">
                  Nenhum pedido anterior registrado para este cliente.
                </div>
              ) : (
                clientOrders.map((ord) => (
                  <div
                    key={ord.id}
                    className="p-4 rounded-xl border border-slate-200 bg-slate-50/70 hover:bg-white hover:shadow-xs transition-all space-y-2"
                  >
                    <div className="flex items-center justify-between">
                      <span className="font-mono text-xs font-black px-2 py-0.5 rounded bg-slate-800 text-white">
                        {ord.orderNumber}
                      </span>
                      <span className="text-xs font-semibold text-emerald-700 bg-emerald-100 px-2 py-0.5 rounded-full">
                        R$ {Number(ord.totalValue || 0).toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
                      </span>
                    </div>

                    <div className="text-xs text-slate-700">
                      <strong>{ord.quantityPieces} peças</strong> • {ord.type} ({ord.fabric})
                    </div>

                    <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-500 pt-1 border-t border-slate-200/60">
                      <span>Venda: {formatBrazilianDate(ord.saleDate)}</span>
                      <span>Prazo: {formatBrazilianDate(ord.promisedDeadline)}</span>
                      <span className="font-medium text-slate-800">Status: {ord.status}</span>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
