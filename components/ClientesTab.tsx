import React, { useState, useMemo, useEffect, useContext } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { supabase } from '../supabaseClient';
import { DashboardContext } from '../DashboardContext';
import {
  Users,
  ArrowUpRight,
  Plus,
  X,
  Search,
  UserPlus,
  ChevronLeft,
  ChevronRight,
  ArrowUp,
  ArrowDown,
  ArrowUpDown,
  Sparkles,
  CheckCircle2,
  UserX
} from 'lucide-react';

interface Cliente {
  id: string;
  name: string;
  phone: string;
  email: string;
  plan?: string;
  status: string;
  endereco?: string;
  datanascimento?: string;
  outrasinformacoes?: string;
  preferencia_produto?: string;
  vestetamanho?: string;
  tamanho_anel?: string;
  data_cadastro?: string;
}

const ClientesTab: React.FC = () => {
  const ctx = useContext(DashboardContext)!;
  const { A, globalSearch, clientesList, refreshClientes } = ctx;

  // Estados locais do Formulário
  const [showForm, setShowForm] = useState(false);
  const [selectedClienteId, setSelectedClienteId] = useState<string | null>(null);

  const [nome, setNome] = useState('');
  const [telefone, setTelefone] = useState('');
  const [email, setEmail] = useState('');
  const [endereco, setEndereco] = useState('');
  const [datanascimento, setDatanascimento] = useState('');
  const [data_cadastro, setDataCadastro] = useState('');
  const [outrasinformacoes, setOutrasinformacoes] = useState('');
  const [preferenciaProduto, setPreferenciaProduto] = useState('');
  const [tamanhoAnel, setTamanhoAnel] = useState('');
  const [status, setStatus] = useState('Ativo');

  // Estados locais de listagem/filtro
  const [selectedFilter, setSelectedFilter] = useState<string | null>(null);
  const [sortField, setSortField] = useState<string | null>(null);
  const [sortOrder, setSortOrder] = useState<'asc' | 'desc'>('asc');
  const [currentPage, setCurrentPage] = useState(1);
  const [localSearch, setLocalSearch] = useState('');

  const itemsPerPage = 14;

  // Helper para verificar se cliente está ativo
  const isClienteAtivo = (statusVal?: string) => {
    if (!statusVal) return true;
    return statusVal.toString().trim().toUpperCase() !== 'INATIVO';
  };

  // Formatar Telefone
  const handlePhoneChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const raw = e.target.value.replace(/\D/g, '');
    let formatted = raw;
    if (raw.length > 2) {
      formatted = `(${raw.slice(0, 2)}) ${raw.slice(2)}`;
    }
    if (raw.length > 7) {
      formatted = `(${raw.slice(0, 2)}) ${raw.slice(2, 7)}-${raw.slice(7, 11)}`;
    }
    setTelefone(formatted);
  };

  // Carregar dados no formulário de edição
  const handleEditClick = (cliente: Cliente) => {
    setSelectedClienteId(cliente.id);
    setNome(cliente.name || '');
    setTelefone(cliente.phone === '(00) 00000-0000' || cliente.phone === '(00)00000-0000' ? '' : cliente.phone || '');
    setEmail(cliente.email || '');
    setEndereco(cliente.endereco || '');
    setDatanascimento(cliente.datanascimento ? cliente.datanascimento.substring(0, 10) : '');
    setDataCadastro(cliente.data_cadastro ? cliente.data_cadastro.substring(0, 10) : '');
    setOutrasinformacoes(cliente.outrasinformacoes || '');
    setPreferenciaProduto(cliente.preferencia_produto || cliente.vestetamanho || '');
    setTamanhoAnel(cliente.tamanho_anel || '');
    setStatus(isClienteAtivo(cliente.status) ? 'Ativo' : 'Inativo');
    setShowForm(true);
  };

  // Resetar Formulário (novos clientes sempre com status Ativo por padrão)
  const resetForm = () => {
    setSelectedClienteId(null);
    setNome('');
    setTelefone('');
    setEmail('');
    setEndereco('');
    setDatanascimento('');
    setDataCadastro('');
    setOutrasinformacoes('');
    setPreferenciaProduto('');
    setTamanhoAnel('');
    setStatus('Ativo');
    setShowForm(false);
  };

  // Salvar/Editar Cliente no Supabase
  const handleFormSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!nome) return;

    try {
      if (selectedClienteId) {
        // Atualizar existente
        const { error } = await supabase
          .from('clientes')
          .update({
            nome,
            celular: telefone || null,
            email: email || null,
            status,
            endereco: endereco || null,
            datanascimento: datanascimento ? datanascimento + 'T00:00:00Z' : null,
            outrasinformacoes: outrasinformacoes || null,
            preferencia_produto: preferenciaProduto || null,
            vestetamanho: preferenciaProduto || null,
            tamanho_anel: tamanhoAnel || null,
            data_cadastro: data_cadastro ? data_cadastro + 'T00:00:00Z' : null
          })
          .eq('id', selectedClienteId);

        if (error) {
          alert('Erro ao atualizar cliente no Supabase: ' + error.message);
          return;
        }
      } else {
        // Criar novo
        const { error } = await supabase
          .from('clientes')
          .insert([
            {
              nome,
              celular: telefone || null,
              email: email || null,
              status,
              endereco: endereco || null,
              datanascimento: datanascimento ? datanascimento + 'T00:00:00Z' : null,
              outrasinformacoes: outrasinformacoes || null,
              preferencia_produto: preferenciaProduto || null,
              vestetamanho: preferenciaProduto || null,
              tamanho_anel: tamanhoAnel || null,
              data_cadastro: data_cadastro ? data_cadastro + 'T00:00:00Z' : new Date().toISOString()
            }
          ]);

        if (error) {
          alert('Erro ao salvar cliente no Supabase: ' + error.message);
          return;
        }
      }

      await refreshClientes();
      resetForm();
    } catch (err: any) {
      console.error(err);
      alert('Erro inesperado: ' + err.message);
    }
  };

  // Estatísticas de Clientes para os KPI Cards
  const clientStats = useMemo(() => {
    let ativos = 0;
    let inativos = 0;
    let comPreferencia = 0;

    clientesList.forEach((c) => {
      if (isClienteAtivo(c.status)) {
        ativos++;
      } else {
        inativos++;
      }
      if (c.preferencia_produto || c.vestetamanho) {
        comPreferencia++;
      }
    });

    return {
      total: clientesList.length,
      ativos,
      inativos,
      comPreferencia
    };
  }, [clientesList]);

  // Filtragem
  const filteredClientes = useMemo(() => {
    const sTermLocal = localSearch.toLowerCase().trim();
    const sTermGlobal = globalSearch.toLowerCase().trim();

    let res = clientesList;

    // Filtros rápidos dos KPI cards
    if (selectedFilter === 'ativos') {
      res = res.filter((c) => isClienteAtivo(c.status));
    } else if (selectedFilter === 'inativos') {
      res = res.filter((c) => !isClienteAtivo(c.status));
    } else if (selectedFilter === 'preferencia') {
      res = res.filter((c) => !!(c.preferencia_produto || c.vestetamanho));
    }

    // Filtro por termos de busca
    if (sTermLocal || sTermGlobal) {
      res = res.filter((c) => {
        const name = c.name ? c.name.toLowerCase() : '';
        const mail = c.email ? c.email.toLowerCase() : '';
        const phone = c.phone ? c.phone.toLowerCase() : '';
        const phoneClean = c.phone ? c.phone.replace(/\D/g, '') : '';
        const addr = c.endereco ? c.endereco.toLowerCase() : '';
        const info = c.outrasinformacoes ? c.outrasinformacoes.toLowerCase() : '';
        const pref = (c.preferencia_produto || c.vestetamanho || '').toLowerCase();
        const anel = (c.tamanho_anel || '').toLowerCase();

        const termCleanGlobal = sTermGlobal.replace(/\D/g, '');
        const matchGlobal =
          !sTermGlobal ||
          name.includes(sTermGlobal) ||
          mail.includes(sTermGlobal) ||
          phone.includes(sTermGlobal) ||
          (termCleanGlobal !== '' && phoneClean.includes(termCleanGlobal)) ||
          addr.includes(sTermGlobal) ||
          info.includes(sTermGlobal) ||
          pref.includes(sTermGlobal);

        const termCleanLocal = sTermLocal.replace(/\D/g, '');
        const matchLocal =
          !sTermLocal ||
          name.includes(sTermLocal) ||
          mail.includes(sTermLocal) ||
          phone.includes(sTermLocal) ||
          (termCleanLocal !== '' && phoneClean.includes(termCleanLocal)) ||
          addr.includes(sTermLocal) ||
          info.includes(sTermLocal) ||
          pref.includes(sTermLocal);

        return matchGlobal && matchLocal;
      });
    }

    return res;
  }, [clientesList, selectedFilter, globalSearch, localSearch]);

  // Ordenação
  const sortedClientes = useMemo(() => {
    if (!sortField) return filteredClientes;

    return [...filteredClientes].sort((a: any, b: any) => {
      let valA = a[sortField];
      let valB = b[sortField];

      if (valA == null) valA = '';
      if (valB == null) valB = '';

      if (sortField === 'data_cadastro' || sortField === 'datanascimento') {
        const timeA = valA ? new Date(valA).getTime() : 0;
        const timeB = valB ? new Date(valB).getTime() : 0;
        return sortOrder === 'asc' ? timeA - timeB : timeB - timeA;
      }

      if (typeof valA === 'string' && typeof valB === 'string') {
        return sortOrder === 'asc'
          ? valA.localeCompare(valB, 'pt-BR')
          : valB.localeCompare(valA, 'pt-BR');
      }

      return valA < valB
        ? (sortOrder === 'asc' ? -1 : 1)
        : valA > valB
        ? (sortOrder === 'asc' ? 1 : -1)
        : 0;
    });
  }, [filteredClientes, sortField, sortOrder]);

  // Paginação
  const totalPages = Math.ceil(sortedClientes.length / itemsPerPage);

  useEffect(() => {
    if (currentPage > totalPages && totalPages > 0) {
      setCurrentPage(totalPages);
    }
  }, [sortedClientes.length, totalPages, currentPage]);

  const paginatedClientes = useMemo(() => {
    const start = (currentPage - 1) * itemsPerPage;
    return sortedClientes.slice(start, start + itemsPerPage);
  }, [sortedClientes, currentPage]);

  const handleSort = (field: string) => {
    if (sortField === field) {
      setSortOrder((prev) => (prev === 'asc' ? 'desc' : 'asc'));
    } else {
      setSortField(field);
      setSortOrder('asc');
    }
    setCurrentPage(1);
  };

  const getPageNumbers = () => {
    const pages = [];
    let start = Math.max(1, currentPage - 2);
    let end = Math.min(totalPages, start + 5 - 1);
    if (end - start + 1 < 5) {
      start = Math.max(1, end - 5 + 1);
    }
    for (let i = start; i <= end; i++) {
      pages.push(i);
    }
    return pages;
  };

  // Auxiliar de cálculo de idade
  const getAgeText = (birthDateStr: string | undefined) => {
    if (!birthDateStr) return '';
    const birth = new Date(birthDateStr);
    if (isNaN(birth.getTime())) return '';
    const today = new Date();
    const birthYear = birth.getUTCFullYear();
    const birthMonth = birth.getUTCMonth();
    const birthDay = birth.getUTCDate();
    let age = today.getFullYear() - birthYear;
    const m = today.getMonth() - birthMonth;
    if (m < 0 || (m === 0 && today.getDate() < birthDay)) {
      age--;
    }
    return age >= 0 ? ` (${age} anos)` : '';
  };

  // Header de Ordenação Auxiliar
  const renderSortableHeader = (field: string, label: string) => {
    const isCurrent = sortField === field;
    return (
      <th
        onClick={() => handleSort(field)}
        className={`p-4 font-semibold uppercase tracking-wider text-xs cursor-pointer select-none ${A.bgHover} transition-colors`}
      >
        <div className="flex items-center gap-1.5">
          <span>{label}</span>
          <span className="text-slate-400">
            {isCurrent ? (
              sortOrder === 'asc' ? (
                <ArrowUp size={14} className="text-brand-purple" />
              ) : (
                <ArrowDown size={14} className="text-brand-purple" />
              )
            ) : (
              <ArrowUpDown size={14} className="opacity-40 hover:opacity-100 transition-opacity" />
            )}
          </span>
        </div>
      </th>
    );
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 15 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4 }}
      className="space-y-4"
    >
      {/* Top Header */}
      <div className="flex justify-between items-center text-left">
        <div className="space-y-0.5">
          <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-[#18181B] flex items-center gap-3">
            <div className="w-8 h-8 rounded-full bg-[#18181B] text-white flex items-center justify-center flex-shrink-0">
              <Users size={16} />
            </div>
            Clientes
          </h1>
          <p className="text-xs sm:text-sm text-[#6B6D76]">
            Consulte, edite ou crie novos clientes da Talyta Piqui Semi Joias.
          </p>
        </div>
        <button
          onClick={() => {
            resetForm();
            setShowForm(true);
          }}
          className="flex items-center gap-2 bg-[#18181B] hover:bg-[#27272A] text-white py-2.5 px-5 rounded-full text-xs font-bold shadow-sm transition-all active:scale-[0.98]"
        >
          <Plus size={16} /> Novo Cliente
        </button>
      </div>

      {/* Grid de Estatísticas — Luxury Pastel Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 select-none">
        {/* Card 1: Total */}
        <motion.div
          whileHover={{ y: -3 }}
          onClick={() => {
            setSelectedFilter(null);
            setCurrentPage(1);
          }}
          className={`border cursor-pointer ${
            selectedFilter === null
              ? 'border-[#18181B] ring-2 ring-[#18181B]/20'
              : 'border-[#EFE8DE] hover:border-[#D5C7B8]'
          } rounded-[18px] p-3.5 sm:p-4 shadow-sm flex flex-col justify-between min-h-[96px] transition-all bg-pastel-purple text-[#3B0764]`}
          title="Mostrar todos os clientes"
        >
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-1.5">
              <Users size={14} className="text-[#3B0764]" />
              <span className="text-[10px] font-bold uppercase tracking-wider text-[#3B0764]/75">
                Total de Clientes
              </span>
            </div>
            <div className="w-5 h-5 rounded-full flex items-center justify-center bg-white/60 text-[#3B0764]">
              <ArrowUpRight size={11} />
            </div>
          </div>
          <div className="mt-1.5 text-left">
            <h4 className="text-xl sm:text-2xl font-extrabold tracking-tight text-[#3B0764]">
              {clientStats.total}
            </h4>
            <p className="text-[10.5px] text-[#3B0764]/80 font-medium mt-0.5">
              Cadastrados no sistema
            </p>
          </div>
          <div className="w-full bg-white/40 h-1 rounded-full mt-2 overflow-hidden">
            <div className="bg-[#3B0764] h-full rounded-full w-full" />
          </div>
        </motion.div>

        {/* Card 2: Ativos */}
        <motion.div
          whileHover={{ y: -3 }}
          onClick={() => {
            setSelectedFilter((prev) => (prev === 'ativos' ? null : 'ativos'));
            setCurrentPage(1);
          }}
          className={`border cursor-pointer ${
            selectedFilter === 'ativos'
              ? 'border-[#18181B] ring-2 ring-[#18181B]/20'
              : 'border-[#EFE8DE] hover:border-[#D5C7B8]'
          } rounded-[18px] p-3.5 sm:p-4 shadow-sm flex flex-col justify-between min-h-[96px] transition-all bg-pastel-mint text-[#064E3B]`}
          title="Filtrar por clientes ativos"
        >
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-1.5">
              <CheckCircle2 size={14} className="text-[#064E3B]" />
              <span className="text-[10px] font-bold uppercase tracking-wider text-[#064E3B]/75">
                Clientes Ativos
              </span>
            </div>
            <div className="w-5 h-5 rounded-full flex items-center justify-center bg-white/60 text-[#064E3B]">
              <ArrowUpRight size={11} />
            </div>
          </div>
          <div className="mt-1.5 text-left">
            <h4 className="text-xl sm:text-2xl font-extrabold tracking-tight text-[#064E3B]">
              {clientStats.ativos}
            </h4>
            <p className="text-[10.5px] text-[#064E3B]/80 font-medium mt-0.5">
              {clientStats.total > 0
                ? `${Math.round((clientStats.ativos / clientStats.total) * 100)}% da base ativa`
                : 'Nenhum'}
            </p>
          </div>
          <div className="w-full bg-white/40 h-1 rounded-full mt-2 overflow-hidden">
            <div
              className="bg-[#064E3B] h-full rounded-full transition-all duration-500"
              style={{
                width: `${clientStats.total > 0 ? (clientStats.ativos / clientStats.total) * 100 : 0}%`
              }}
            />
          </div>
        </motion.div>

        {/* Card 3: Com Preferência */}
        <motion.div
          whileHover={{ y: -3 }}
          onClick={() => {
            setSelectedFilter((prev) => (prev === 'preferencia' ? null : 'preferencia'));
            setCurrentPage(1);
          }}
          className={`border cursor-pointer ${
            selectedFilter === 'preferencia'
              ? 'border-[#18181B] ring-2 ring-[#18181B]/20'
              : 'border-[#EFE8DE] hover:border-[#D5C7B8]'
          } rounded-[18px] p-3.5 sm:p-4 shadow-sm flex flex-col justify-between min-h-[96px] transition-all bg-pastel-ochre text-[#451A03]`}
          title="Filtrar por clientes com preferência de produto cadastrada"
        >
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-1.5">
              <Sparkles size={14} className="text-[#451A03]" />
              <span className="text-[10px] font-bold uppercase tracking-wider text-[#451A03]/75">
                Com Preferência
              </span>
            </div>
            <div className="w-5 h-5 rounded-full flex items-center justify-center bg-white/60 text-[#451A03]">
              <ArrowUpRight size={11} />
            </div>
          </div>
          <div className="mt-1.5 text-left">
            <h4 className="text-xl sm:text-2xl font-extrabold tracking-tight text-[#451A03]">
              {clientStats.comPreferencia}
            </h4>
            <p className="text-[10.5px] text-[#451A03]/80 font-medium mt-0.5">
              Gostos e estilos anotados
            </p>
          </div>
          <div className="w-full bg-white/40 h-1 rounded-full mt-2 overflow-hidden">
            <div
              className="bg-[#451A03] h-full rounded-full transition-all duration-500"
              style={{
                width: `${clientStats.total > 0 ? (clientStats.comPreferencia / clientStats.total) * 100 : 0}%`
              }}
            />
          </div>
        </motion.div>

        {/* Card 4: Inativos */}
        <motion.div
          whileHover={{ y: -3 }}
          onClick={() => {
            setSelectedFilter((prev) => (prev === 'inativos' ? null : 'inativos'));
            setCurrentPage(1);
          }}
          className={`border cursor-pointer ${
            selectedFilter === 'inativos'
              ? 'border-[#18181B] ring-2 ring-[#18181B]/20'
              : 'border-[#EFE8DE] hover:border-[#D5C7B8]'
          } rounded-[18px] p-3.5 sm:p-4 shadow-sm flex flex-col justify-between min-h-[96px] transition-all bg-pastel-peach text-[#4C0519]`}
          title="Filtrar por clientes inativos"
        >
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-1.5">
              <UserX size={14} className="text-[#4C0519]" />
              <span className="text-[10px] font-bold uppercase tracking-wider text-[#4C0519]/75">
                Inativos
              </span>
            </div>
            <div className="w-5 h-5 rounded-full flex items-center justify-center bg-white/60 text-[#4C0519]">
              <ArrowUpRight size={11} />
            </div>
          </div>
          <div className="mt-1.5 text-left">
            <h4 className="text-xl sm:text-2xl font-extrabold tracking-tight text-[#4C0519]">
              {clientStats.inativos}
            </h4>
            <p className="text-[10.5px] text-[#4C0519]/80 font-medium mt-0.5">
              Clientes desativados
            </p>
          </div>
          <div className="w-full bg-white/40 h-1 rounded-full mt-2 overflow-hidden">
            <div
              className="bg-[#4C0519] h-full rounded-full transition-all duration-500"
              style={{
                width: `${clientStats.total > 0 ? (clientStats.inativos / clientStats.total) * 100 : 0}%`
              }}
            />
          </div>
        </motion.div>
      </div>

      {/* Formulário de Criação/Edição — Luxury Pastel */}
      <AnimatePresence>
        {showForm && (
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 10 }}
            transition={{ duration: 0.2 }}
            className="bg-white border border-[#EFE8DE] rounded-[28px] p-6 shadow-[0_10px_30px_-10px_rgba(0,0,0,0.04)] text-left"
          >
            <div className="flex items-center justify-between gap-4 mb-6 pb-3 border-b border-[#EFE8DE]">
              <h3 className="font-bold text-base flex items-center gap-2.5 text-[#18181B]">
                <div className="w-7 h-7 rounded-full bg-[#18181B] text-white flex items-center justify-center">
                  <UserPlus size={14} />
                </div>
                {selectedClienteId ? `Editar Cliente: ${nome}` : 'Cadastrar Novo Cliente'}
              </h3>
              <div className="flex items-center gap-2.5">
                <span className="text-[10px] font-bold uppercase tracking-wider text-[#6B6D76]">
                  Status
                </span>
                <button
                  type="button"
                  role="switch"
                  aria-checked={status === 'Ativo'}
                  onClick={() => setStatus((s) => (s === 'Ativo' ? 'Inativo' : 'Ativo'))}
                  className={`relative inline-flex h-5 w-10 items-center rounded-full transition-colors duration-200 focus:outline-none cursor-pointer ${
                    status === 'Ativo' ? 'bg-[#18181B]' : 'bg-[#E4E4E7]'
                  }`}
                  title={`Status atual: ${status}. Clique para mudar para ${status === 'Ativo' ? 'Inativo' : 'Ativo'}`}
                >
                  <span
                    className={`inline-block h-3.5 w-3.5 transform rounded-full bg-white shadow-sm transition-transform duration-200 ${
                      status === 'Ativo' ? 'translate-x-5' : 'translate-x-1'
                    }`}
                  />
                </button>
                <span className={`text-xs font-bold transition-colors ${status === 'Ativo' ? 'text-emerald-700' : 'text-[#6B6D76]'}`}>
                  {status}
                </span>
              </div>
            </div>

            <form onSubmit={handleFormSubmit} className="grid grid-cols-1 md:grid-cols-12 gap-4 items-end">
              <div className="col-span-12 md:col-span-4 space-y-1">
                <label className="text-[10px] font-bold uppercase tracking-wider text-[#6B6D76]">
                  Nome
                </label>
                <input
                  type="text"
                  required
                  placeholder="Nome do cliente"
                  value={nome}
                  onChange={(e) => setNome(e.target.value)}
                  className="w-full p-2.5 rounded-full border border-[#EFE8DE] bg-[#FAF7F2] outline-none text-xs font-medium text-[#18181B] focus:border-[#18181B]"
                />
              </div>

              <div className="col-span-12 md:col-span-4 space-y-1">
                <label className="text-[10px] font-bold uppercase tracking-wider text-[#6B6D76]">
                  Telefone/WhatsApp
                </label>
                <input
                  type="text"
                  placeholder="(00) 00000-0000"
                  maxLength={15}
                  value={telefone}
                  onChange={handlePhoneChange}
                  className="w-full p-2.5 rounded-full border border-[#EFE8DE] bg-[#FAF7F2] outline-none text-xs font-medium text-[#18181B] focus:border-[#18181B]"
                />
              </div>

              <div className="col-span-12 md:col-span-4 space-y-1">
                <label className="text-[10px] font-bold uppercase tracking-wider text-[#6B6D76]">
                  E-mail
                </label>
                <input
                  type="email"
                  placeholder="email@exemplo.com"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full p-2.5 rounded-full border border-[#EFE8DE] bg-[#FAF7F2] outline-none text-xs font-medium text-[#18181B] focus:border-[#18181B]"
                />
              </div>

              <div className="col-span-12 md:col-span-6 space-y-1">
                <label className="text-[10px] font-bold uppercase tracking-wider text-[#6B6D76]">
                  Endereço
                </label>
                <input
                  type="text"
                  placeholder="Rua, número, bairro"
                  value={endereco}
                  onChange={(e) => setEndereco(e.target.value)}
                  className="w-full p-2.5 rounded-full border border-[#EFE8DE] bg-[#FAF7F2] outline-none text-xs font-medium text-[#18181B] focus:border-[#18181B]"
                />
              </div>

              <div className="col-span-12 md:col-span-3 space-y-1">
                <label className="text-[10px] font-bold uppercase tracking-wider text-[#6B6D76]">
                  Data de Nascimento
                </label>
                <input
                  type="date"
                  value={datanascimento}
                  onChange={(e) => setDatanascimento(e.target.value)}
                  className="w-full p-2.5 rounded-full border border-[#EFE8DE] bg-[#FAF7F2] outline-none text-xs font-medium text-[#18181B] focus:border-[#18181B]"
                />
              </div>

              <div className="col-span-12 md:col-span-3 space-y-1">
                <label className="text-[10px] font-bold uppercase tracking-wider text-[#6B6D76]">
                  Data de Cadastro
                </label>
                <input
                  type="date"
                  value={data_cadastro}
                  onChange={(e) => setDataCadastro(e.target.value)}
                  className="w-full p-2.5 rounded-full border border-[#EFE8DE] bg-[#FAF7F2] outline-none text-xs font-medium text-[#18181B] focus:border-[#18181B]"
                />
              </div>

              {/* Campo Preferência de Produto */}
              <div className="col-span-12 md:col-span-6 space-y-1">
                <label className="text-[10px] font-bold uppercase tracking-wider text-[#6B6D76]">
                  Preferência de Produto
                </label>
                <input
                  type="text"
                  placeholder="Ex: Brincos, Colares, Anéis, Ouro 18k, Prata 925"
                  value={preferenciaProduto}
                  onChange={(e) => setPreferenciaProduto(e.target.value)}
                  className="w-full p-2.5 rounded-full border border-[#EFE8DE] bg-[#FAF7F2] outline-none text-xs font-medium text-[#18181B] focus:border-[#18181B]"
                />
              </div>

               {/* Campo Tamanho do Anel */}
               <div className="col-span-12 md:col-span-6 space-y-1">
                 <label className="text-[10px] font-bold uppercase tracking-wider text-[#6B6D76]">
                   Tamanho do Anel
                 </label>
                 <input
                   type="text"
                   placeholder="Ex: 14, 16, 18, 20"
                   value={tamanhoAnel}
                   onChange={(e) => setTamanhoAnel(e.target.value)}
                   className="w-full p-2.5 rounded-full border border-[#EFE8DE] bg-[#FAF7F2] outline-none text-xs font-medium text-[#18181B] focus:border-[#18181B]"
                 />
               </div>

              <div className="col-span-12 md:col-span-6 space-y-1">
                <label className="text-[10px] font-bold uppercase tracking-wider text-[#6B6D76]">
                  Outras Informações
                </label>
                <input
                  type="text"
                  placeholder="Ex: Informações sobre o cliente, como: local de trabalho e outros."
                  value={outrasinformacoes}
                  onChange={(e) => setOutrasinformacoes(e.target.value)}
                  className="w-full p-2.5 rounded-full border border-[#EFE8DE] bg-[#FAF7F2] outline-none text-xs font-medium text-[#18181B] focus:border-[#18181B]"
                />
              </div>

              <div className="col-span-12 flex justify-end gap-2 mt-3 pt-3 border-t border-[#EFE8DE]">
                <button
                  type="button"
                  onClick={resetForm}
                  className="px-5 py-2 rounded-full text-xs font-bold text-[#6B6D76] hover:bg-[#FAF7F2] transition-all"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="bg-[#18181B] hover:bg-[#27272A] text-white px-6 py-2 rounded-full text-xs font-bold shadow-sm cursor-pointer"
                >
                  Salvar
                </button>
              </div>
            </form>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Barra de Busca Local */}
      <div className="bg-white border border-[#EFE8DE] rounded-[24px] p-4 shadow-[0_10px_30px_-10px_rgba(0,0,0,0.04)] text-left">
        <div className="relative w-full">
          <span className="absolute inset-y-0 left-0 flex items-center pl-4 text-[#9E9FA8]">
            <Search size={16} />
          </span>
          <input
            type="text"
            value={localSearch}
            onChange={(e) => {
              setLocalSearch(e.target.value);
              setCurrentPage(1);
            }}
            placeholder="Buscar por nome, preferência de produto, telefone, endereço ou observações..."
            className="w-full pl-11 pr-10 py-2.5 text-xs rounded-full border border-[#EFE8DE] bg-[#FAF7F2] text-[#18181B] outline-none focus:border-[#18181B] transition-all"
          />
          {localSearch && (
            <button
              onClick={() => {
                setLocalSearch('');
                setCurrentPage(1);
              }}
              className="absolute inset-y-0 right-0 flex items-center pr-4 text-[#9E9FA8] hover:text-[#18181B] transition-colors"
              title="Limpar pesquisa"
            >
              <X size={15} />
            </button>
          )}
        </div>
      </div>

      {/* Tabela de Clientes — Luxury Pastel */}
      <div className="bg-white border border-[#EFE8DE] rounded-[28px] overflow-hidden shadow-[0_10px_30px_-10px_rgba(0,0,0,0.04)] text-left">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="border-b border-[#EFE8DE] bg-[#FAF7F2] text-[#6B6D76]">
                {renderSortableHeader('name', 'Nome')}
                <th className="p-4 font-semibold uppercase tracking-wider text-[10px]">Telefone</th>
                <th className="p-4 font-semibold uppercase tracking-wider text-[10px]">E-mail</th>
                {renderSortableHeader('datanascimento', 'Data Nascimento')}
                {renderSortableHeader('data_cadastro', 'Data Cadastro')}
                {renderSortableHeader('preferencia_produto', 'Preferência de Produto')}
                <th className="p-4 font-semibold uppercase tracking-wider text-[10px]">Tamanho do Anel</th>
                <th className="p-4 font-semibold uppercase tracking-wider text-[10px]">Endereço</th>
                <th className="p-4 font-semibold uppercase tracking-wider text-[10px]">Observações</th>
                <th className="p-4 font-semibold uppercase tracking-wider text-[10px]">Status</th>
              </tr>
            </thead>
            <tbody>
              {paginatedClientes.length === 0 ? (
                <tr>
                  <td colSpan={10} className="p-12 text-center text-[#6B6D76]">
                    <div className="flex flex-col items-center justify-center gap-2 max-w-sm mx-auto">
                      <div className="p-4 rounded-full bg-[#FAF7F2] text-[#9E9FA8]">
                        <Users size={26} />
                      </div>
                      <span className="font-bold text-sm text-[#18181B]">
                        Nenhum cliente encontrado
                      </span>
                      <span className="text-xs text-[#6B6D76]">
                        Nenhum registro corresponde aos filtros de busca atuais.
                      </span>
                    </div>
                  </td>
                </tr>
              ) : (
                paginatedClientes.map((c) => {
                  const isEditing = selectedClienteId === c.id;
                  return (
                    <tr
                      key={c.id}
                      onClick={() => handleEditClick(c)}
                      className={`group border-b border-[#EFE8DE] transition-colors cursor-pointer ${
                        isEditing
                          ? 'bg-pastel-ochre/30'
                          : 'hover:bg-[#FAF7F2]'
                      }`}
                      title="Clique para editar este cliente"
                    >
                      <td className="p-4 font-bold text-[#18181B]">
                        <div className="flex items-center justify-between gap-2">
                          <span>{c.name}</span>
                          <span className="text-[#9E9FA8] opacity-0 group-hover:opacity-100 group-hover:text-[#18181B] transition-all">
                            <svg
                              xmlns="http://www.w3.org/2000/svg"
                              width="12"
                              height="12"
                              viewBox="0 0 24 24"
                              fill="none"
                              stroke="currentColor"
                              strokeWidth="2.5"
                              strokeLinecap="round"
                              strokeLinejoin="round"
                            >
                              <path d="M12 20h9" />
                              <path d="M16.5 3.5a2.12 2.12 0 0 1 3 3L7 19l-4 1 1-4Z" />
                            </svg>
                          </span>
                        </div>
                      </td>
                      <td className="p-4 text-xs font-semibold text-[#18181B]">{c.phone}</td>
                      <td className="p-4 text-xs text-[#6B6D76]">{c.email || '-'}</td>
                      <td className="p-4 text-xs text-[#18181B]">
                        {c.datanascimento
                          ? `${new Date(c.datanascimento).toLocaleDateString('pt-BR', {
                              timeZone: 'UTC'
                            })}${getAgeText(c.datanascimento)}`
                          : '-'}
                      </td>
                      <td className="p-4 text-xs text-[#18181B]">
                        {c.data_cadastro ? new Date(c.data_cadastro).toLocaleDateString('pt-BR') : '-'}
                      </td>
                      <td className="p-4 text-xs">
                        {c.preferencia_produto || c.vestetamanho ? (
                          <span className="px-2.5 py-1 rounded-full bg-pastel-purple/30 border border-[#DCBEF9] text-[#3B0764] text-[11px] font-bold inline-flex items-center gap-1">
                            <Sparkles size={11} className="text-[#3B0764]" />
                            {c.preferencia_produto || c.vestetamanho}
                          </span>
                        ) : (
                          <span className="text-[#9E9FA8] font-normal">-</span>
                        )}
                      </td>
                      <td className="p-4 text-xs text-[#18181B] font-medium">
                        {c.tamanho_anel || '-'}
                      </td>
                      <td className="p-4 text-xs max-w-[180px] truncate text-[#6B6D76]" title={c.endereco}>
                        {c.endereco || '-'}
                      </td>
                      <td className="p-4 text-xs max-w-[180px] truncate text-[#6B6D76]" title={c.outrasinformacoes}>
                        {c.outrasinformacoes || '-'}
                      </td>
                      <td className="p-4">
                        {(() => {
                          const active = isClienteAtivo(c.status);
                          return (
                            <span
                              className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[10px] font-bold ${
                                active ? 'bg-pastel-mint text-[#064E3B]' : 'bg-pastel-peach text-[#4C0519]'
                              }`}
                            >
                              <span className={`w-1.5 h-1.5 rounded-full ${active ? 'bg-[#064E3B]' : 'bg-[#4C0519]'}`} />
                              {active ? 'Ativo' : 'Inativo'}
                            </span>
                          );
                        })()}
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        {/* Paginação footer */}
        {totalPages > 1 && (
          <div className="flex flex-col sm:flex-row items-center justify-between gap-4 p-4 border-t border-[#EFE8DE] bg-[#FAF7F2]">
            <div className="text-xs text-[#6B6D76] font-medium">
              Exibindo <span className="font-bold text-[#18181B]">{Math.min((currentPage - 1) * itemsPerPage + 1, filteredClientes.length)}</span> a{' '}
              <span className="font-bold text-[#18181B]">{Math.min(currentPage * itemsPerPage, filteredClientes.length)}</span> de{' '}
              <span className="font-bold text-[#18181B]">{filteredClientes.length}</span> clientes
            </div>
            <div className="flex items-center gap-1.5">
              <button
                onClick={() => setCurrentPage((p) => Math.max(p - 1, 1))}
                disabled={currentPage === 1}
                className={`p-2 rounded-full border transition-all cursor-pointer ${
                  currentPage === 1
                    ? 'opacity-40 cursor-not-allowed border-[#EFE8DE] bg-white text-[#9E9FA8]'
                    : 'border-[#EFE8DE] bg-white text-[#18181B] hover:bg-[#F5EDE4] active:scale-95'
                }`}
                title="Página Anterior"
              >
                <ChevronLeft size={14} />
              </button>
              {getPageNumbers().map((pageNum) => (
                <button
                  key={pageNum}
                  onClick={() => setCurrentPage(pageNum)}
                  className={`w-8 h-8 rounded-full text-xs font-bold transition-all cursor-pointer border ${
                    currentPage === pageNum
                      ? 'bg-[#18181B] border-[#18181B] text-white shadow-sm'
                      : 'border-[#EFE8DE] bg-white text-[#18181B] hover:bg-[#FAF7F2] active:scale-95'
                  }`}
                >
                  {pageNum}
                </button>
              ))}
              <button
                onClick={() => setCurrentPage((p) => Math.min(p + 1, totalPages))}
                disabled={currentPage === totalPages}
                className={`p-2 rounded-full border transition-all cursor-pointer ${
                  currentPage === totalPages
                    ? 'opacity-40 cursor-not-allowed border-[#EFE8DE] bg-white text-[#9E9FA8]'
                    : 'border-[#EFE8DE] bg-white text-[#18181B] hover:bg-[#F5EDE4] active:scale-95'
                }`}
                title="Próxima Página"
              >
                <ChevronRight size={14} />
              </button>
            </div>
          </div>
        )}
      </div>
    </motion.div>
  );
};

export default ClientesTab;
