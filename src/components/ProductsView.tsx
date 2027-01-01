import React, { useState } from 'react';
import { ProductRecord, ItemType, FabricType, PrintTechnique } from '../types.ts';
import { api } from '../services/api.ts';
import {
  Shirt,
  Search,
  Plus,
  Clock,
  Edit2,
  Trash2,
  X,
  AlertTriangle,
} from 'lucide-react';

interface ProductsViewProps {
  products: ProductRecord[];
  onRefreshProducts: () => void;
}

export const ProductsView: React.FC<ProductsViewProps> = ({
  products,
  onRefreshProducts,
}) => {
  const [searchTerm, setSearchTerm] = useState('');
  const [isFormModalOpen, setIsFormModalOpen] = useState(false);
  const [editingProduct, setEditingProduct] = useState<ProductRecord | null>(null);

  // Form State
  const [name, setName] = useState('');
  const [itemType, setItemType] = useState<string>(ItemType.CAMISA_BASICA);
  const [defaultFabric, setDefaultFabric] = useState<string>(FabricType.DRY_FIT);
  const [defaultTechnique, setDefaultTechnique] = useState<string>(PrintTechnique.SUBLIMACAO_TOTAL);
  const [basePrice, setBasePrice] = useState<number>(38.0);
  const [productionMinutes, setProductionMinutes] = useState<number>(4.0);
  const [description, setDescription] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<number | null>(null);
  const [deletingId, setDeletingId] = useState<number | null>(null);

  const filteredProducts = products.filter((p) => {
    const term = searchTerm.toLowerCase();
    return (
      p.name.toLowerCase().includes(term) ||
      p.itemType.toLowerCase().includes(term) ||
      p.defaultFabric.toLowerCase().includes(term) ||
      p.defaultTechnique.toLowerCase().includes(term)
    );
  });

  const handleOpenAdd = () => {
    setEditingProduct(null);
    setName('');
    setItemType(ItemType.CAMISA_BASICA);
    setDefaultFabric(FabricType.DRY_FIT);
    setDefaultTechnique(PrintTechnique.SUBLIMACAO_TOTAL);
    setBasePrice(38.0);
    setProductionMinutes(4.0);
    setDescription('');
    setFormError(null);
    setIsFormModalOpen(true);
  };

  const handleOpenEdit = (prod: ProductRecord) => {
    setEditingProduct(prod);
    setName(prod.name);
    setItemType(prod.itemType);
    setDefaultFabric(prod.defaultFabric);
    setDefaultTechnique(prod.defaultTechnique);
    setBasePrice(prod.basePrice);
    setProductionMinutes(prod.productionMinutesPerUnit);
    setDescription(prod.description || '');
    setFormError(null);
    setIsFormModalOpen(true);
  };

  const handleSaveProduct = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);
    if (!name.trim() || basePrice <= 0) {
      setFormError('Nome do modelo e Preço base maior que zero são obrigatórios.');
      return;
    }

    setSubmitting(true);
    try {
      const payload = {
        name: name.trim(),
        itemType,
        defaultFabric,
        defaultTechnique,
        basePrice,
        productionMinutesPerUnit: Math.max(0.5, productionMinutes),
        description: description.trim() || undefined,
      };

      if (editingProduct) {
        await api.updateProduct(editingProduct.id, payload);
      } else {
        await api.createProduct(payload);
      }
      setIsFormModalOpen(false);
      onRefreshProducts();
    } catch (err: any) {
      setFormError(err?.message || 'Erro ao salvar produto.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async (prod: ProductRecord) => {
    if (deletingId === prod.id) return;
    setActionError(null);
    setDeletingId(prod.id);
    try {
      await api.deleteProduct(prod.id);
      setConfirmDeleteId(null);
      onRefreshProducts();
    } catch (err: any) {
      setActionError(err?.message || 'Erro ao excluir modelo.');
    } finally {
      setDeletingId(null);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="bg-white rounded-2xl p-4 sm:p-6 border border-slate-200/80 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 text-slate-900 font-bold text-xl sm:text-2xl">
            <Shirt className="w-6 h-6 text-blue-600" />
            <h1>Catálogo de Produtos & Fichas de Modelos</h1>
          </div>
          <p className="text-xs sm:text-sm text-slate-500 mt-1">
            Padronização de modelos, tecidos padrão, tempos de produção por peça e tabela de preços base.
          </p>
        </div>

        <button
          onClick={handleOpenAdd}
          className="inline-flex items-center justify-center gap-2 px-4 py-2.5 bg-blue-600 hover:bg-blue-700 active:bg-blue-800 text-white text-sm font-semibold rounded-xl shadow-xs transition-colors cursor-pointer min-h-[44px]"
        >
          <Plus className="w-4 h-4" />
          <span>Novo Modelo de Produto</span>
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

      {/* Search Bar */}
      <div className="relative">
        <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
        <input
          type="text"
          placeholder="Buscar modelos por nome, tipo, tecido ou técnica..."
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
          className="w-full pl-10 pr-4 py-3 bg-white border border-slate-200 rounded-xl text-sm text-slate-800 placeholder-slate-400 focus:outline-hidden focus:ring-2 focus:ring-blue-500 focus:border-transparent min-h-[44px] shadow-2xs"
        />
      </div>

      {/* Product Cards Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {filteredProducts.map((prod) => {
          const isConfirmingDelete = confirmDeleteId === prod.id;
          return (
            <div
              key={prod.id}
              className="bg-white rounded-2xl border border-slate-200/80 p-5 shadow-xs hover:shadow-md transition-shadow flex flex-col justify-between"
            >
              <div>
                <div className="flex items-start justify-between gap-2 pb-3 border-b border-slate-100">
                  <div className="min-w-0">
                    <h3 className="font-bold text-slate-900 text-base truncate">{prod.name}</h3>
                    <span className="inline-block mt-1 text-[11px] font-semibold text-blue-700 bg-blue-50 px-2 py-0.5 rounded-md">
                      {prod.itemType}
                    </span>
                  </div>
                  <div className="flex items-center gap-1 shrink-0">
                    <button
                      onClick={() => handleOpenEdit(prod)}
                      className="p-2 text-slate-400 hover:text-slate-700 hover:bg-slate-100 rounded-lg transition-colors cursor-pointer min-h-[44px] min-w-[44px] flex items-center justify-center"
                      title="Editar produto"
                    >
                      <Edit2 className="w-4 h-4" />
                    </button>

                    {isConfirmingDelete ? (
                      <div className="flex items-center gap-1 bg-rose-50 border border-rose-200 rounded-lg px-1.5 py-0.5">
                        <button
                          type="button"
                          onClick={() => handleDelete(prod)}
                          disabled={deletingId === prod.id}
                          className="px-2 py-1 bg-rose-600 hover:bg-rose-700 text-white text-[11px] font-bold rounded cursor-pointer min-h-[34px] disabled:opacity-50"
                        >
                          {deletingId === prod.id ? '...' : 'Excluir'}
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
                        onClick={() => setConfirmDeleteId(prod.id)}
                        className="p-2 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition-colors cursor-pointer min-h-[44px] min-w-[44px] flex items-center justify-center"
                        title="Excluir produto"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    )}
                  </div>
                </div>

                {prod.description && (
                  <p className="text-xs text-slate-600 mt-2 line-clamp-2">{prod.description}</p>
                )}

                <div className="mt-3 space-y-1.5 text-xs text-slate-600 bg-slate-50 p-3 rounded-xl">
                  <div className="flex items-center justify-between">
                    <span className="text-slate-500">Tecido Padrão:</span>
                    <span className="font-medium text-slate-800">{prod.defaultFabric}</span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-slate-500">Técnica Padrão:</span>
                    <span className="font-medium text-slate-800">{prod.defaultTechnique}</span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-slate-500">Tempo de Costura/Peça:</span>
                    <span className="font-medium text-slate-800 flex items-center gap-1">
                      <Clock className="w-3 h-3 text-slate-400" />
                      {prod.productionMinutesPerUnit} min
                    </span>
                  </div>
                </div>
              </div>

              <div className="mt-4 pt-3 border-t border-slate-100 flex items-center justify-between">
                <div>
                  <span className="text-[11px] text-slate-400 block">Preço Base Sugerido</span>
                  <span className="text-lg font-black text-emerald-700">
                    R$ {Number(prod.basePrice).toFixed(2)}
                  </span>
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {filteredProducts.length === 0 && (
        <div className="bg-white rounded-2xl border border-slate-200 p-12 text-center">
          <Shirt className="w-12 h-12 text-slate-300 mx-auto mb-3" />
          <h3 className="text-base font-semibold text-slate-800">Nenhum modelo encontrado</h3>
          <p className="text-xs text-slate-500 max-w-md mx-auto mt-1">
            Cadastre os modelos de camisas e fardamentos para agilizar a precificação e o cálculo de tempo na criação dos pedidos.
          </p>
          <button
            onClick={handleOpenAdd}
            className="mt-4 inline-flex items-center gap-2 px-4 py-2.5 bg-blue-600 text-white text-xs font-semibold rounded-xl cursor-pointer min-h-[44px]"
          >
            <Plus className="w-4 h-4" />
            <span>Cadastrar Modelo de Produto</span>
          </button>
        </div>
      )}

      {/* Modal Adicionar / Editar Produto */}
      {isFormModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-slate-900/60 backdrop-blur-xs">
          <div className="bg-white w-full max-w-lg rounded-2xl shadow-xl border border-slate-200 overflow-hidden max-h-[92vh] flex flex-col">
            <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between shrink-0">
              <h2 className="font-bold text-slate-900 text-base">
                {editingProduct ? 'Editar Modelo de Produto' : 'Novo Modelo de Produto'}
              </h2>
              <button
                onClick={() => setIsFormModalOpen(false)}
                className="p-2 text-slate-400 hover:text-slate-600 rounded-lg cursor-pointer min-h-[44px] min-w-[44px] flex items-center justify-center"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveProduct} className="p-5 space-y-4 overflow-y-auto flex-1">
              {formError && (
                <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 text-xs font-semibold flex items-center gap-2">
                  <AlertTriangle className="w-4 h-4 text-rose-600 shrink-0" />
                  <span>{formError}</span>
                </div>
              )}

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Nome do Modelo / Produto *
                </label>
                <input
                  type="text"
                  required
                  placeholder="Ex: Camisa Básica Gola Redonda"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="w-full px-3 py-2.5 border border-slate-200 rounded-xl text-sm focus:ring-2 focus:ring-blue-500 focus:outline-hidden min-h-[44px]"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Tipo de Peça</label>
                  <select
                    value={itemType}
                    onChange={(e) => setItemType(e.target.value)}
                    className="w-full px-3 py-2.5 border border-slate-200 rounded-xl text-sm focus:ring-2 focus:ring-blue-500 focus:outline-hidden bg-white min-h-[44px]"
                  >
                    {Object.values(ItemType).map((t) => (
                      <option key={t} value={t}>{t}</option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Tecido Padrão</label>
                  <select
                    value={defaultFabric}
                    onChange={(e) => setDefaultFabric(e.target.value)}
                    className="w-full px-3 py-2.5 border border-slate-200 rounded-xl text-sm focus:ring-2 focus:ring-blue-500 focus:outline-hidden bg-white min-h-[44px]"
                  >
                    {Object.values(FabricType).map((f) => (
                      <option key={f} value={f}>{f}</option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Técnica Padrão</label>
                  <select
                    value={defaultTechnique}
                    onChange={(e) => setDefaultTechnique(e.target.value)}
                    className="w-full px-3 py-2.5 border border-slate-200 rounded-xl text-sm focus:ring-2 focus:ring-blue-500 focus:outline-hidden bg-white min-h-[44px]"
                  >
                    {Object.values(PrintTechnique).map((tech) => (
                      <option key={tech} value={tech}>{tech}</option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Preço Base (R$) *</label>
                  <input
                    type="number"
                    step="0.50"
                    min="0.50"
                    required
                    value={basePrice}
                    onChange={(e) => setBasePrice(parseFloat(e.target.value) || 0)}
                    className="w-full px-3 py-2.5 border border-slate-200 rounded-xl text-sm focus:ring-2 focus:ring-blue-500 focus:outline-hidden min-h-[44px]"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Tempo Médio de Costura/Montagem por Peça (minutos)
                </label>
                <input
                  type="number"
                  step="0.1"
                  min="0.5"
                  value={productionMinutes}
                  onChange={(e) => setProductionMinutes(parseFloat(e.target.value) || 1)}
                  className="w-full px-3 py-2.5 border border-slate-200 rounded-xl text-sm focus:ring-2 focus:ring-blue-500 focus:outline-hidden min-h-[44px]"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Descrição / Ficha Técnica</label>
                <textarea
                  rows={2}
                  placeholder="Detalhes de costura, reforço, acabamento..."
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  className="w-full px-3 py-2 border border-slate-200 rounded-xl text-sm focus:ring-2 focus:ring-blue-500 focus:outline-hidden"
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
                  className="px-5 py-2.5 bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold rounded-xl shadow-xs cursor-pointer min-h-[44px] disabled:opacity-50"
                >
                  {submitting ? 'Salvando...' : editingProduct ? 'Atualizar Modelo' : 'Cadastrar Modelo'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
