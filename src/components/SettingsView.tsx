import React, { useState, useEffect } from 'react';
import { SectorCapacity, Employee } from '../types.ts';
import {
  Save,
  Plus,
  Trash2,
  CheckCircle2,
  Download,
  Upload,
  AlertTriangle,
} from 'lucide-react';

interface SettingsViewProps {
  sectors: SectorCapacity[];
  employees: Employee[];
  onSaveSectors: (updatedSectors: SectorCapacity[]) => Promise<void> | void;
  onSaveEmployees: (updatedEmployees: Employee[]) => Promise<void> | void;
  onExportBackup: () => void;
  onImportBackup: (jsonStr: string) => boolean | void;
  onResetFactoryData: () => void;
}

export const SettingsView: React.FC<SettingsViewProps> = ({
  sectors,
  employees,
  onSaveSectors,
  onSaveEmployees,
  onExportBackup,
  onImportBackup,
}) => {
  const [currentSectors, setCurrentSectors] = useState<SectorCapacity[]>(sectors);
  const [currentEmployees, setCurrentEmployees] = useState<Employee[]>(employees);
  const [activeTab, setActiveTab] = useState<'sectors' | 'employees' | 'backup'>('sectors');
  const [savedSuccessMessage, setSavedSuccessMessage] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    setCurrentSectors(sectors);
  }, [sectors]);

  useEffect(() => {
    setCurrentEmployees(employees);
  }, [employees]);

  const showSuccess = (msg: string) => {
    setErrorMessage(null);
    setSavedSuccessMessage(msg);
    setTimeout(() => setSavedSuccessMessage(null), 3500);
  };

  // Setores Edit
  const handleSectorChange = (index: number, field: keyof SectorCapacity, value: string) => {
    const parsed = parseFloat(value);
    const sanitized =
      field === 'standardMinutesPerUnit'
        ? Math.max(0.1, Number.isNaN(parsed) ? 0.1 : parsed)
        : Math.max(1, Number.isNaN(parsed) ? 1 : Math.round(parsed));

    setCurrentSectors((prev) => {
      const updated = [...prev];
      updated[index] = {
        ...updated[index],
        [field]: sanitized,
      };
      return updated;
    });
  };

  const handleSaveSectorsSubmit = async () => {
    setSaving(true);
    setErrorMessage(null);
    try {
      await onSaveSectors(currentSectors);
      showSuccess('Capacidades dos setores atualizadas e salvas no PostgreSQL!');
    } catch (err: any) {
      setErrorMessage(err?.message || 'Erro ao salvar setores no banco de dados.');
    } finally {
      setSaving(false);
    }
  };

  // Funcionários Edit
  const handleEmployeeChange = (id: string, field: keyof Employee, value: any) => {
    setCurrentEmployees((prev) =>
      prev.map((emp) => (emp.id === id ? { ...emp, [field]: value } : emp))
    );
  };

  const handleAddEmployee = () => {
    const newEmp: Employee = {
      id: `emp-${Date.now()}`,
      name: 'Novo Colaborador',
      role: 'Operador de Produção',
      sectorKey: 'COSTURA',
      shift: 'Integral',
      dailyCapacityEstimated: 80,
      active: true,
    };
    setCurrentEmployees((prev) => [...prev, newEmp]);
  };

  const handleDeleteEmployee = (id: string) => {
    setCurrentEmployees((prev) => prev.filter((e) => e.id !== id));
  };

  const handleSaveEmployeesSubmit = async () => {
    setSaving(true);
    setErrorMessage(null);
    try {
      await onSaveEmployees(currentEmployees);
      showSuccess('Equipe de produção atualizada e salva no PostgreSQL!');
    } catch (err: any) {
      setErrorMessage(err?.message || 'Erro ao salvar equipe no banco de dados.');
    } finally {
      setSaving(false);
    }
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    setErrorMessage(null);
    if (e.target.files && e.target.files[0]) {
      const reader = new FileReader();
      reader.onload = (event) => {
        try {
          const content = event.target?.result as string;
          const ok = onImportBackup(content);
          if (ok === false) {
            setErrorMessage('Arquivo de backup inválido ou incompatível.');
          } else {
            showSuccess('Backup restaurado com sucesso!');
          }
        } catch {
          setErrorMessage('Erro ao ler o arquivo de backup JSON.');
        }
      };
      reader.readAsText(e.target.files[0]);
      e.target.value = '';
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-extrabold text-slate-900 tracking-tight">
            Configurações e Parâmetros da Fábrica DK
          </h2>
          <p className="text-xs text-slate-500">
            Ajuste a capacidade nominal diária dos setores, tempos operacionais e cadastro de operadores
          </p>
        </div>

        {/* Notificação de Sucesso ou Erro */}
        {savedSuccessMessage && (
          <div className="px-3 py-2 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-bold flex items-center gap-1.5 animate-in fade-in">
            <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
            <span>{savedSuccessMessage}</span>
          </div>
        )}
        {errorMessage && (
          <div className="px-3 py-2 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 text-xs font-bold flex items-center gap-1.5">
            <AlertTriangle className="w-4 h-4 text-rose-600 shrink-0" />
            <span>{errorMessage}</span>
          </div>
        )}
      </div>

      {/* Navegação de Abas */}
      <div className="flex items-center gap-2 border-b border-slate-200 pb-2 text-xs font-bold overflow-x-auto">
        <button
          onClick={() => setActiveTab('sectors')}
          className={`px-4 py-2.5 rounded-xl transition-all whitespace-nowrap cursor-pointer min-h-[42px] ${
            activeTab === 'sectors'
              ? 'bg-black text-[#5DFF3F] shadow-sm'
              : 'text-slate-600 hover:bg-slate-100'
          }`}
        >
          Capacidade dos Setores ({currentSectors.length})
        </button>
        <button
          onClick={() => setActiveTab('employees')}
          className={`px-4 py-2.5 rounded-xl transition-all whitespace-nowrap cursor-pointer min-h-[42px] ${
            activeTab === 'employees'
              ? 'bg-black text-[#5DFF3F] shadow-sm'
              : 'text-slate-600 hover:bg-slate-100'
          }`}
        >
          Equipe de Produção ({currentEmployees.length})
        </button>
        <button
          onClick={() => setActiveTab('backup')}
          className={`px-4 py-2.5 rounded-xl transition-all whitespace-nowrap cursor-pointer min-h-[42px] ${
            activeTab === 'backup'
              ? 'bg-black text-[#5DFF3F] shadow-sm'
              : 'text-slate-600 hover:bg-slate-100'
          }`}
        >
          Backup & Dados
        </button>
      </div>

      {/* ABA 1: SETORES */}
      {activeTab === 'sectors' && (
        <div className="bg-white p-5 sm:p-6 rounded-2xl border border-slate-200 shadow-sm space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-slate-100">
            <div>
              <h3 className="font-extrabold text-sm text-slate-900">
                Capacidades Diárias e Tempo Padrão por Setor
              </h3>
              <p className="text-xs text-slate-500">
                Esses valores alimentam diretamente o motor de inteligência e o simulador de prazos
              </p>
            </div>

            <button
              onClick={handleSaveSectorsSubmit}
              disabled={saving}
              className="px-4 py-2.5 rounded-xl bg-black hover:bg-neutral-800 disabled:opacity-60 text-[#5DFF3F] font-bold text-xs flex items-center justify-center gap-1.5 transition-all shadow-md active:scale-95 cursor-pointer min-h-[44px]"
            >
              <Save className="w-4 h-4 text-[#5DFF3F]" />
              <span>{saving ? 'Salvando...' : 'Salvar Setores'}</span>
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {currentSectors.map((sector, index) => (
              <div
                key={sector.id}
                className="p-4 rounded-xl border border-slate-200 bg-slate-50/50 space-y-3 text-xs"
              >
                <div className="flex items-center justify-between">
                  <span className="font-black text-sm text-slate-900">{sector.name}</span>
                  <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-slate-200 text-slate-700 uppercase">
                    {sector.key}
                  </span>
                </div>

                <div>
                  <label className="block text-[10px] font-bold text-slate-500 uppercase mb-1">
                    Capacidade Diária ({sector.unit})
                  </label>
                  <input
                    type="number"
                    min="1"
                    step="1"
                    value={sector.dailyCapacity}
                    onChange={(e) => handleSectorChange(index, 'dailyCapacity', e.target.value)}
                    className="w-full px-3 py-2 rounded-lg border border-slate-300 font-black text-slate-900 focus:outline-hidden focus:ring-1 focus:ring-black min-h-[40px]"
                  />
                </div>

                <div>
                  <label className="block text-[10px] font-bold text-slate-500 uppercase mb-1">
                    Tempo Padrão (minutos/{sector.unit === 'pedidos' ? 'pedido' : 'peça'})
                  </label>
                  <input
                    type="number"
                    min="0.1"
                    step="0.1"
                    value={sector.standardMinutesPerUnit}
                    onChange={(e) => handleSectorChange(index, 'standardMinutesPerUnit', e.target.value)}
                    className="w-full px-3 py-2 rounded-lg border border-slate-300 font-bold text-slate-900 focus:outline-hidden focus:ring-1 focus:ring-black min-h-[40px]"
                  />
                </div>

                <div>
                  <label className="block text-[10px] font-bold text-slate-500 uppercase mb-1">
                    Operadores Alocados
                  </label>
                  <input
                    type="number"
                    min="1"
                    step="1"
                    value={sector.activeEmployeesCount}
                    onChange={(e) => handleSectorChange(index, 'activeEmployeesCount', e.target.value)}
                    className="w-full px-3 py-2 rounded-lg border border-slate-300 font-bold text-slate-900 focus:outline-hidden focus:ring-1 focus:ring-black min-h-[40px]"
                  />
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* ABA 2: EQUIPE */}
      {activeTab === 'employees' && (
        <div className="bg-white p-5 sm:p-6 rounded-2xl border border-slate-200 shadow-sm space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-slate-100">
            <div>
              <h3 className="font-extrabold text-sm text-slate-900">
                Operadores e Colaboradores da Fábrica
              </h3>
              <p className="text-xs text-slate-500">
                Vincule funcionários às etapas e calcule a carga de trabalho individual
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                onClick={handleAddEmployee}
                className="px-3 py-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 font-bold text-xs flex items-center gap-1 transition-colors cursor-pointer min-h-[44px]"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Adicionar Colaborador</span>
              </button>
              <button
                onClick={handleSaveEmployeesSubmit}
                disabled={saving}
                className="px-4 py-2.5 rounded-xl bg-black hover:bg-neutral-800 disabled:opacity-60 text-[#5DFF3F] font-bold text-xs flex items-center gap-1.5 transition-all shadow-md active:scale-95 cursor-pointer min-h-[44px]"
              >
                <Save className="w-4 h-4 text-[#5DFF3F]" />
                <span>{saving ? 'Salvando...' : 'Salvar Equipe'}</span>
              </button>
            </div>
          </div>

          <div className="divide-y divide-slate-100 border border-slate-200 rounded-xl overflow-hidden text-xs">
            {currentEmployees.map((emp) => (
              <div
                key={emp.id}
                className="p-3.5 bg-white hover:bg-slate-50 grid grid-cols-1 sm:grid-cols-5 gap-3 items-center"
              >
                <div>
                  <label className="text-[10px] font-bold text-slate-400 block sm:hidden mb-1">Nome</label>
                  <input
                    type="text"
                    value={emp.name}
                    onChange={(e) => handleEmployeeChange(emp.id, 'name', e.target.value)}
                    className="w-full px-2.5 py-2 rounded-lg border border-slate-300 font-bold text-slate-900 focus:outline-hidden focus:ring-1 focus:ring-black min-h-[40px]"
                  />
                </div>

                <div>
                  <label className="text-[10px] font-bold text-slate-400 block sm:hidden mb-1">Função</label>
                  <input
                    type="text"
                    value={emp.role}
                    onChange={(e) => handleEmployeeChange(emp.id, 'role', e.target.value)}
                    className="w-full px-2.5 py-2 rounded-lg border border-slate-300 text-slate-700 focus:outline-hidden focus:ring-1 focus:ring-black min-h-[40px]"
                  />
                </div>

                <div>
                  <label className="text-[10px] font-bold text-slate-400 block sm:hidden mb-1">Setor</label>
                  <select
                    value={emp.sectorKey}
                    onChange={(e) => handleEmployeeChange(emp.id, 'sectorKey', e.target.value)}
                    className="w-full px-2.5 py-2 rounded-lg border border-slate-300 font-bold text-slate-800 focus:outline-hidden focus:ring-1 focus:ring-black bg-white min-h-[40px]"
                  >
                    {currentSectors.map((s) => (
                      <option key={s.key} value={s.key}>
                        {s.name}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="text-[10px] font-bold text-slate-400 block sm:hidden mb-1">Capacidade Est.</label>
                  <input
                    type="number"
                    min="1"
                    value={emp.dailyCapacityEstimated}
                    onChange={(e) =>
                      handleEmployeeChange(
                        emp.id,
                        'dailyCapacityEstimated',
                        Math.max(1, Number(e.target.value) || 1)
                      )
                    }
                    className="w-full px-2.5 py-2 rounded-lg border border-slate-300 font-bold text-slate-800 focus:outline-hidden focus:ring-1 focus:ring-black min-h-[40px]"
                  />
                </div>

                <div className="flex items-center justify-between sm:justify-end gap-2">
                  <label className="flex items-center gap-1.5 cursor-pointer text-[11px] font-semibold text-slate-600 min-h-[40px]">
                    <input
                      type="checkbox"
                      checked={emp.active}
                      onChange={(e) => handleEmployeeChange(emp.id, 'active', e.target.checked)}
                      className="rounded text-black focus:ring-black w-4 h-4"
                    />
                    <span>Ativo</span>
                  </label>

                  <button
                    onClick={() => handleDeleteEmployee(emp.id)}
                    className="p-2 text-slate-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition-colors cursor-pointer min-h-[40px] min-w-[40px] flex items-center justify-center"
                    title="Remover colaborador"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* ABA 3: BACKUP E DADOS */}
      {activeTab === 'backup' && (
        <div className="bg-white p-5 sm:p-6 rounded-2xl border border-slate-200 shadow-sm space-y-5 text-xs">
          <div>
            <h3 className="font-extrabold text-sm text-slate-900">
              Persistência e Segurança dos Dados DK
            </h3>
            <p className="text-xs text-slate-500">
              Os pedidos, clientes, catálogo e capacidades são gravados no PostgreSQL e podem ser exportados em JSON a qualquer momento.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2">
            <div className="p-4 rounded-xl border border-slate-200 bg-slate-50 flex flex-col justify-between">
              <div>
                <h4 className="font-bold text-slate-800 text-sm">Exportar Backup Completo</h4>
                <p className="text-slate-500 mt-1">
                  Baixe um arquivo JSON contendo todos os pedidos cadastrados, histórico de etapas e parâmetros da produção.
                </p>
              </div>

              <button
                onClick={onExportBackup}
                className="mt-4 px-4 py-2.5 rounded-xl bg-black hover:bg-neutral-800 text-[#5DFF3F] font-bold text-xs flex items-center justify-center gap-2 transition-all shadow-sm cursor-pointer min-h-[44px]"
              >
                <Download className="w-4 h-4" />
                <span>Exportar Dados (JSON)</span>
              </button>
            </div>

            <div className="p-4 rounded-xl border border-slate-200 bg-slate-50 flex flex-col justify-between">
              <div>
                <h4 className="font-bold text-slate-800 text-sm">Importar Backup</h4>
                <p className="text-slate-500 mt-1">
                  Restaure uma base de dados previamente exportada para consulta local.
                </p>
              </div>

              <label className="mt-4 px-4 py-2.5 rounded-xl bg-slate-200 hover:bg-slate-300 text-slate-800 font-bold text-xs flex items-center justify-center gap-2 cursor-pointer transition-all min-h-[44px]">
                <Upload className="w-4 h-4" />
                <span>Selecionar Arquivo JSON</span>
                <input
                  type="file"
                  accept=".json"
                  onChange={handleFileUpload}
                  className="hidden"
                />
              </label>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
