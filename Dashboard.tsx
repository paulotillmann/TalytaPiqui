import React, { useState, useEffect, useMemo } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Outlet, NavLink, useNavigate, useLocation } from 'react-router-dom';
import { supabase } from './supabaseClient';
import { DashboardContext, DashboardContextType } from './DashboardContext';
import {
  LayoutDashboard,
  Users,
  FolderHeart,
  DollarSign,
  Settings,
  Search,
  Plus,
  Bell,
  MessageSquare,
  LogOut,
  ArrowUpRight,
  CreditCard,
  History,
  Camera,
  Lock,
  Eye,
  EyeOff,
  Check,
  RefreshCw,
  Gift,
  Trophy,
  X
} from 'lucide-react';

interface DashboardProps {
  onLogout: () => void;
}

const Dashboard: React.FC<DashboardProps> = ({ onLogout }) => {
  const navigate = useNavigate();
  const location = useLocation();
  const [globalSearch, setGlobalSearch] = useState<string>('');

  // Estados Globais de Dados (Sincronizados com o Supabase)
  const [clientesList, setClientesList] = useState<any[]>([]);
  const [gruposList, setGruposList] = useState<any[]>([]);
  const [consorciosList, setConsorciosList] = useState<any[]>([]);
  const [currentUser, setCurrentUser] = useState<any>(null);

  // Modais
  const [showProfileModal, setShowProfileModal] = useState(false);
  const [showBirthdaysModal, setShowBirthdaysModal] = useState(false);
  const [modalName, setModalName] = useState('');
  const [modalPhone, setModalPhone] = useState('');
  const [modalPassword, setModalPassword] = useState('');
  const [modalConfirmPassword, setModalConfirmPassword] = useState('');
  const [showModalPassword, setShowModalPassword] = useState(false);
  const [showModalConfirmPassword, setShowModalConfirmPassword] = useState(false);
  const [isModalSaving, setIsModalSaving] = useState(false);
  const [modalImageFile, setModalImageFile] = useState<File | null>(null);
  const [modalImagePreview, setModalImagePreview] = useState<string | null>(null);
  const [changeModalPasswordChecked, setChangeModalPasswordChecked] = useState(false);
  const [modalErrorMsg, setModalErrorMsg] = useState<string | null>(null);
  const [modalSuccessMsg, setModalSuccessMsg] = useState<string | null>(null);

  const fetchProfile = async () => {
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (user) {
        const { data: profile } = await supabase
          .from('usuarios')
          .select('*')
          .eq('id', user.id)
          .single();
        if (profile) {
          setCurrentUser(profile);
        }
      }
    } catch (err) {
      console.error('Erro ao buscar perfil do usuário atual:', err);
    }
  };

  useEffect(() => {
    if (currentUser) {
      setModalName(currentUser.nome || '');
      setModalPhone(currentUser.celular || '');
      setModalImagePreview(currentUser.foto_url || null);
    }
  }, [currentUser]);

  const handleModalAvatarChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      const file = e.target.files[0];
      setModalImageFile(file);
      setModalImagePreview(URL.createObjectURL(file));
    }
  };

  const handleUpdateProfileFromModal = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsModalSaving(true);
    setModalErrorMsg(null);
    setModalSuccessMsg(null);

    try {
      let finalFotoUrl = currentUser?.foto_url;

      if (modalImageFile && currentUser) {
        const fileExt = modalImageFile.name.split('.').pop();
        const fileName = `${currentUser.id}_${Date.now()}.${fileExt}`;
        const filePath = `${currentUser.id}/${fileName}`;

        const { error: uploadError } = await supabase.storage
          .from('avatars')
          .upload(filePath, modalImageFile, { upsert: true });

        if (uploadError) throw new Error(`Erro no upload da imagem: ${uploadError.message}`);

        const { data: urlData } = supabase.storage
          .from('avatars')
          .getPublicUrl(filePath);

        finalFotoUrl = urlData.publicUrl;
      }

      const { error: updateError } = await supabase
        .from('usuarios')
        .update({
          nome: modalName,
          celular: modalPhone,
          foto_url: finalFotoUrl,
          updated_at: new Date().toISOString()
        })
        .eq('id', currentUser.id);

      if (updateError) throw updateError;

      if (changeModalPasswordChecked && modalPassword) {
        if (modalPassword !== modalConfirmPassword) {
          throw new Error('As senhas digitadas não coincidem.');
        }
        if (modalPassword.length < 6) {
          throw new Error('A senha deve ter pelo menos 6 caracteres.');
        }

        const { error: passwordError } = await supabase.auth.updateUser({
          password: modalPassword
        });

        if (passwordError) throw passwordError;
        setModalPassword('');
        setModalConfirmPassword('');
        setChangeModalPasswordChecked(false);
      }

      setModalSuccessMsg('Perfil atualizado com sucesso!');
      await fetchProfile();
      setTimeout(() => setShowProfileModal(false), 800);
    } catch (err: any) {
      console.error(err);
      let msg = err.message || 'Erro ao atualizar perfil.';
      if (msg.includes('New password should be different from the old password')) {
        msg = 'A nova senha deve ser diferente da sua senha atual.';
      }
      setModalErrorMsg(msg);
    } finally {
      setIsModalSaving(false);
    }
  };

  // Carregar Clientes do Supabase
  const refreshClientes = async () => {
    try {
      let allData: any[] = [];
      let from = 0;
      const step = 1000;
      let hasMore = true;

      while (hasMore) {
        const to = from + step - 1;
        const { data, error } = await supabase
          .from('clientes')
          .select('*')
          .order('nome', { ascending: true })
          .range(from, to);

        if (error) {
          console.error('Erro ao buscar clientes no Supabase:', error);
          return;
        }

        if (data && data.length > 0) {
          allData = [...allData, ...data];
          if (data.length < step) {
            hasMore = false;
          } else {
            from += step;
          }
        } else {
          hasMore = false;
        }
      }

      const formatted = allData.map((c) => ({
        id: c.id,
        name: c.nome,
        phone: c.celular || '(00) 00000-0000',
        email: c.email || '',
        plan: c.plano || 'Básico',
        status: (c.status && c.status.toString().toUpperCase() === 'INATIVO') ? 'Inativo' : 'Ativo',
        endereco: c.endereco,
        datanascimento: c.datanascimento,
        outrasinformacoes: c.outrasinformacoes,
        preferencia_produto: c.preferencia_produto || c.vestetamanho || '',
        vestetamanho: c.vestetamanho,
        tamanho_anel: c.tamanho_anel || '',
        data_cadastro: c.data_cadastro
      }));
      setClientesList(formatted);
    } catch (err) {
      console.error('Erro de conexão com o Supabase:', err);
    }
  };

  // Carregar Grupos do Supabase
  const refreshGrupos = async () => {
    try {
      const { data, error } = await supabase
        .from('grupos')
        .select('*')
        .order('mesinicial_date', { ascending: false });
      if (error) {
        console.error('Erro ao buscar grupos no Supabase:', error);
        return;
      }
      if (data) {
        setGruposList(data);
      }
    } catch (err) {
      console.error('Erro de conexão com o Supabase:', err);
    }
  };

  // Carregar Consórcios do Supabase
  const refreshConsorcios = async () => {
    try {
      let allData: any[] = [];
      let from = 0;
      const step = 1000;
      let hasMore = true;

      while (hasMore) {
        const to = from + step - 1;
        const { data, error } = await supabase
          .from('consorcios')
          .select(`
            *,
            clientes (nome, outrasinformacoes, celular, vestetamanho, preferencia_produto, tamanho_anel),
            grupos (periodo_text, valorcota_number, encerrado_boolean)
          `)
          .order('created_at', { ascending: false })
          .range(from, to);

        if (error) {
          console.error('Erro ao buscar consórcios no Supabase:', error);
          return;
        }

        if (data && data.length > 0) {
          allData = [...allData, ...data];
          if (data.length < step) {
            hasMore = false;
          } else {
            from += step;
          }
        } else {
          hasMore = false;
        }
      }

      setConsorciosList(allData);
    } catch (err) {
      console.error('Erro de conexão com o Supabase:', err);
    }
  };

  // Carregamento Inicial
  useEffect(() => {
    refreshClientes();
    refreshGrupos();
    refreshConsorcios();
    fetchProfile();
  }, []);

  // Clientes que fazem aniversário hoje
  const aniversariantesHoje = useMemo(() => {
    const hoje = new Date();
    const diaHoje = hoje.getDate();
    const mesHoje = hoje.getMonth();

    return clientesList.filter((c) => {
      if (!c.datanascimento) return false;
      try {
        const d = new Date(c.datanascimento);
        if (isNaN(d.getTime())) return false;
        return d.getUTCDate() === diaHoje && d.getUTCMonth() === mesHoje;
      } catch {
        return false;
      }
    }).sort((a, b) => a.name.localeCompare(b.name));
  }, [clientesList]);

  // Design Tokens Luxury Pastel (Objeto A)
  const A = {
    bg: "bg-[#FAF7F2] text-[#18181B]",
    card: "bg-white border-[#EFE8DE] shadow-[0_10px_30px_-10px_rgba(0,0,0,0.04)]",
    textPrimary: "text-[#18181B]",
    textMuted: "text-[#6B6D76]",
    border: "border-[#EFE8DE]",
    bgLight: "bg-[#FAF7F2]",
    bgHover: "hover:bg-[#F5EDE4]",
    inputText: "bg-white text-[#18181B] border-[#EFE8DE] focus:border-[#18181B]",
    tableHeader: "bg-[#FAF7F2] text-[#6B6D76]",
    tableRowHover: "hover:bg-[#FAF7F2]/60"
  };

  // Itens de Navegação Top Bar
  const navTabs = [
    { id: 'dashboard', label: 'Dashboard', path: '/', icon: LayoutDashboard },
    { id: 'clientes', label: 'Clientes', path: '/clientes', icon: Users },
    { id: 'grupos', label: 'Grupos', path: '/grupos', icon: FolderHeart },
    { id: 'consorcios', label: 'Consórcios', path: '/consorcios', icon: DollarSign },
    { id: 'sorteio', label: 'Sorteio', path: '/sorteio', icon: Trophy },
    { id: 'crediarios', label: 'Crediários', path: '/crediarios', icon: CreditCard },
    { id: 'historico', label: 'Históricos', path: '/historicos', icon: History },
  ];

  const contextValue: DashboardContextType = {
    A,
    globalSearch,
    clientesList,
    gruposList,
    consorciosList,
    currentUser,
    refreshClientes,
    refreshGrupos,
    refreshConsorcios,
    refreshProfile: fetchProfile
  };

  const getAge = (birthdateStr: string) => {
    try {
      const birth = new Date(birthdateStr);
      const today = new Date();
      let age = today.getFullYear() - birth.getUTCFullYear();
      const monthDiff = today.getMonth() - birth.getUTCMonth();
      if (monthDiff < 0 || (monthDiff === 0 && today.getDate() < birth.getUTCDate())) {
        age--;
      }
      return age;
    } catch {
      return 0;
    }
  };

  return (
    <DashboardContext.Provider value={contextValue}>
      <div className="flex flex-col min-h-screen bg-[#FAF7F2] text-[#18181B] font-sans antialiased">
        
        {/* TOP NAVIGATION BAR — Luxury Pastel Style */}
        <header className="sticky top-0 z-40 w-full bg-[#FAF7F2]/90 backdrop-blur-md border-b border-[#EFE8DE] px-4 md:px-8 py-3 transition-all">
          <div className="max-w-[1600px] mx-auto flex items-center justify-between gap-4">
            
            {/* Lado Esquerdo: Logo & Branding */}
            <NavLink to="/" className="flex items-center gap-3 group flex-shrink-0">
              <div className="w-12 h-12 rounded-full overflow-hidden border border-[#EFE8DE] bg-white shadow-sm flex items-center justify-center p-0.5 group-hover:scale-105 transition-transform">
                <img
                  src="/import/logo_talytaPiqui_.png"
                  alt="Talyta Piqui Semi Joias"
                  className="w-full h-full object-contain"
                />
              </div>
              <div className="flex flex-col">
                <span className="font-bold text-base md:text-lg text-[#18181B] tracking-tight leading-none">
                  Talyta Piqui Semi Joias
                </span>
                <span className="text-[11px] font-medium text-[#6B6D76] tracking-wider uppercase mt-0.5">
                  Gestão & Consórcios
                </span>
              </div>
            </NavLink>

            {/* Centro: Abas de Navegação (Top Navbar Tabs) */}
            <nav className="hidden lg:flex items-center gap-1 bg-[#F5EDE4]/60 p-1.5 rounded-full border border-[#EFE8DE]/80 shadow-inner">
              {navTabs.map((tab) => {
                const isTabActive = tab.path === '/' 
                  ? location.pathname === '/' 
                  : location.pathname.startsWith(tab.path);

                const IconComponent = tab.icon;

                return (
                  <NavLink
                    key={tab.id}
                    to={tab.path}
                    className={`flex items-center gap-2 px-4 py-2 text-xs font-semibold rounded-full transition-all duration-200 ${
                      isTabActive
                        ? 'bg-[#18181B] text-white shadow-sm font-bold'
                        : 'text-[#6B6D76] hover:text-[#18181B] hover:bg-white/50'
                    }`}
                  >
                    <IconComponent size={14} className={isTabActive ? 'text-white' : 'text-[#6B6D76]'} />
                    <span>{tab.label}</span>
                  </NavLink>
                );
              })}
            </nav>

            {/* Lado Direito: Aniversários, Notificações, Perfil e Ações */}
            <div className="flex items-center gap-2.5">

              {/* Botão de Aniversariantes do Dia */}
              <div className="relative">
                <button
                  onClick={() => setShowBirthdaysModal((prev) => !prev)}
                  className="w-9 h-9 rounded-full bg-white border border-[#EFE8DE] flex items-center justify-center text-[#6B6D76] hover:text-[#18181B] hover:bg-[#FAF7F2] shadow-sm transition-all relative"
                  title="Aniversariantes do Dia"
                >
                  <Gift size={16} className={aniversariantesHoje.length > 0 ? "text-[#D97706]" : ""} />
                  {aniversariantesHoje.length > 0 && (
                    <span className="absolute -top-0.5 -right-0.5 w-4 h-4 rounded-full bg-pastel-ochre text-[#451A03] border border-[#E5C294] text-[10px] font-bold flex items-center justify-center">
                      {aniversariantesHoje.length}
                    </span>
                  )}
                </button>

                {/* Popover de Aniversariantes */}
                <AnimatePresence>
                  {showBirthdaysModal && (
                    <>
                      <div 
                        className="fixed inset-0 z-40 cursor-default" 
                        onClick={() => setShowBirthdaysModal(false)}
                      />
                      <motion.div
                        initial={{ opacity: 0, y: 8, scale: 0.96 }}
                        animate={{ opacity: 1, y: 0, scale: 1 }}
                        exit={{ opacity: 0, y: 8, scale: 0.96 }}
                        transition={{ duration: 0.15 }}
                        className="absolute right-0 mt-2 w-80 bg-white border border-[#EFE8DE] rounded-[24px] shadow-[0_14px_34px_-10px_rgba(0,0,0,0.08)] z-50 overflow-hidden"
                      >
                        <div className="flex justify-between items-center p-4 border-b border-[#EFE8DE] bg-[#FAF7F2]/50">
                          <div className="flex items-center gap-2">
                            <div className="w-6 h-6 rounded-full bg-pastel-ochre flex items-center justify-center text-[#451A03]">
                              <Gift size={13} />
                            </div>
                            <span className="font-bold text-xs text-[#18181B]">Aniversariantes</span>
                          </div>
                          {aniversariantesHoje.length > 0 && (
                            <span className="text-[10px] font-bold px-2.5 py-0.5 rounded-full bg-pastel-ochre text-[#451A03] border border-[#E5C294]">
                              {aniversariantesHoje.length} HOJE
                            </span>
                          )}
                        </div>

                        <div className="p-3 space-y-2 max-h-[300px] overflow-y-auto">
                          {aniversariantesHoje.length === 0 ? (
                            <div className="text-center py-6">
                              <Gift size={24} className="mx-auto text-[#9E9FA8] opacity-40 mb-2" />
                              <p className="text-xs font-semibold text-[#18181B]">Nenhum aniversariante hoje</p>
                              <p className="text-[10px] text-[#6B6D76] mt-0.5">Não há aniversariantes no dia de hoje. 🎈</p>
                            </div>
                          ) : (
                            aniversariantesHoje.map((c) => {
                              const age = c.datanascimento ? getAge(c.datanascimento) : null;
                              const phone = c.phone || '';
                              const formattedPhone = phone && phone !== '(00) 00000-0000' ? phone.replace(/\D/g, '') : '';
                              const message = encodeURIComponent(`Parabéns, ${c.name}! Feliz aniversário! Nós da equipe Talyta Piqui desejamos a você muita saúde, felicidades e conquistas! 🎉🎂`);
                              const whatsappUrl = formattedPhone ? `https://wa.me/55${formattedPhone}?text=${message}` : '#';

                              return (
                                <div key={c.id} className="flex flex-col gap-1.5 p-2.5 bg-[#FAF7F2] border border-[#EFE8DE] rounded-xl">
                                  <div className="flex items-center justify-between gap-2">
                                    <span className="font-bold text-xs text-[#18181B] truncate flex-1" title={c.name}>
                                      {c.name}
                                    </span>
                                    {age !== null && age > 0 && (
                                      <span className="text-[10px] text-[#6B6D76] font-medium bg-white px-2 py-0.5 rounded-full border border-[#EFE8DE]">
                                        {age} anos
                                      </span>
                                    )}
                                  </div>
                                  {phone && phone !== '(00) 00000-0000' ? (
                                    <div className="flex justify-between items-center text-[10px]">
                                      <span className="text-[#6B6D76]">{phone}</span>
                                      <a
                                        href={whatsappUrl}
                                        target="_blank"
                                        rel="noopener noreferrer"
                                        className="font-bold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-full border border-emerald-200 hover:bg-emerald-100 flex items-center gap-1"
                                      >
                                        WhatsApp
                                      </a>
                                    </div>
                                  ) : (
                                    <span className="text-[10px] text-[#9E9FA8]">Sem telefone cadastrado</span>
                                  )}
                                </div>
                              );
                            })
                          )}
                        </div>

                        <div className="p-2.5 bg-[#FAF7F2]/60 border-t border-[#EFE8DE] flex justify-center">
                          <button
                            onClick={() => setShowBirthdaysModal(false)}
                            className="text-[11px] font-semibold text-[#18181B] hover:underline"
                          >
                            Fechar
                          </button>
                        </div>
                      </motion.div>
                    </>
                  )}
                </AnimatePresence>
              </div>

              {/* Botão de Notificações */}
              <NavLink
                to="/notificacoes"
                className={({ isActive }) => `w-9 h-9 rounded-full border flex items-center justify-center transition-all shadow-sm ${
                  isActive
                    ? 'bg-[#18181B] text-white border-[#18181B]'
                    : 'bg-white text-[#6B6D76] border-[#EFE8DE] hover:text-[#18181B] hover:bg-[#FAF7F2]'
                }`}
                title="Notificações"
              >
                <Bell size={16} />
              </NavLink>

              {/* Botão de Configurações */}
              <NavLink
                to="/configuracoes"
                className={({ isActive }) => `w-9 h-9 rounded-full border flex items-center justify-center transition-all shadow-sm ${
                  isActive
                    ? 'bg-[#18181B] text-white border-[#18181B]'
                    : 'bg-white text-[#6B6D76] border-[#EFE8DE] hover:text-[#18181B] hover:bg-[#FAF7F2]'
                }`}
                title="Configurações"
              >
                <Settings size={16} />
              </NavLink>

              <div className="h-5 w-px bg-[#EFE8DE] mx-1" />

              {/* Perfil do Usuário */}
              <div
                onClick={() => setShowProfileModal(true)}
                className="flex items-center gap-2.5 pl-1 pr-2 py-1 rounded-full bg-white border border-[#EFE8DE] hover:border-neutral-400 cursor-pointer transition-all shadow-sm"
                title="Editar Perfil"
              >
                <div className="w-7 h-7 rounded-full overflow-hidden bg-pastel-purple text-[#3B0764] font-bold flex items-center justify-center text-xs flex-shrink-0">
                  {currentUser?.foto_url ? (
                    <img
                      src={currentUser.foto_url}
                      alt={currentUser.nome}
                      className="object-cover w-full h-full"
                    />
                  ) : (
                    <span>{(currentUser?.nome || currentUser?.email || 'U').charAt(0).toUpperCase()}</span>
                  )}
                </div>
                <span className="hidden sm:block text-xs font-semibold text-[#18181B] max-w-[100px] truncate">
                  {currentUser?.nome?.split(' ')[0] || 'Perfil'}
                </span>
              </div>

              {/* Logout */}
              <button
                onClick={async () => {
                  await onLogout();
                  navigate('/login');
                }}
                className="w-9 h-9 rounded-full bg-white border border-[#EFE8DE] flex items-center justify-center text-[#6B6D76] hover:text-rose-600 hover:bg-rose-50 hover:border-rose-200 shadow-sm transition-all"
                title="Sair do Sistema"
              >
                <LogOut size={15} />
              </button>

            </div>

          </div>

          {/* Menu Mobile de Abas (Visível apenas em telas pequenas) */}
          <div className="flex lg:hidden items-center gap-1 overflow-x-auto no-scrollbar pt-2.5 border-t border-[#EFE8DE] mt-2.5">
            {navTabs.map((tab) => {
              const isTabActive = tab.path === '/' 
                ? location.pathname === '/' 
                : location.pathname.startsWith(tab.path);
              const IconComponent = tab.icon;

              return (
                <NavLink
                  key={tab.id}
                  to={tab.path}
                  className={`flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-full flex-shrink-0 transition-all ${
                    isTabActive
                      ? 'bg-[#18181B] text-white'
                      : 'bg-white text-[#6B6D76] border border-[#EFE8DE]'
                  }`}
                >
                  <IconComponent size={13} />
                  <span>{tab.label}</span>
                </NavLink>
              );
            })}
          </div>

        </header>

        {/* CONTAINER DO CONTEÚDO PRINCIPAL (Outlet) */}
        <main className="flex-1 w-full max-w-[1600px] mx-auto px-4 pt-3 pb-6 md:px-8 md:pt-4 md:pb-8">
          <AnimatePresence mode="wait">
            <Outlet />
          </AnimatePresence>
        </main>

        {/* MODAL DE EDIÇÃO DE PERFIL — Luxury Pastel */}
        <AnimatePresence>
          {showProfileModal && (
            <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.2 }}
                onClick={() => setShowProfileModal(false)}
                className="absolute inset-0 bg-neutral-900/30 backdrop-blur-sm"
              />
              <motion.div
                initial={{ opacity: 0, scale: 0.95, y: 15 }}
                animate={{ opacity: 1, scale: 1, y: 0 }}
                exit={{ opacity: 0, scale: 0.95, y: 15 }}
                transition={{ type: 'spring', damping: 25, stiffness: 300 }}
                className="relative w-full max-w-[480px] bg-white border border-[#EFE8DE] rounded-[28px] shadow-[0_20px_50px_rgba(0,0,0,0.1)] overflow-hidden z-10"
              >
                {/* Header do Modal */}
                <div className="flex items-center justify-between px-6 pt-6 pb-4 border-b border-[#EFE8DE]">
                  <div className="flex items-center gap-3">
                    <div className="w-8 h-8 rounded-full bg-[#18181B] text-white flex items-center justify-center">
                      <Settings size={16} />
                    </div>
                    <div>
                      <h2 className="font-bold text-lg text-[#18181B]">Editar Perfil</h2>
                      <p className="text-[11px] text-[#6B6D76]">
                        Personalize suas informações e foto.
                      </p>
                    </div>
                  </div>
                  <button
                    onClick={() => setShowProfileModal(false)}
                    className="w-8 h-8 rounded-full bg-neutral-100 hover:bg-neutral-200 text-[#6B6D76] flex items-center justify-center transition-colors"
                  >
                    <X size={15} />
                  </button>
                </div>

                {/* Form de Perfil */}
                <form onSubmit={handleUpdateProfileFromModal} className="p-6 space-y-5">
                  {/* Upload de Avatar */}
                  <div className="flex items-center gap-4 p-3 bg-[#FAF7F2] rounded-2xl border border-[#EFE8DE]">
                    <div className="relative group w-16 h-16 rounded-full overflow-hidden border border-[#EFE8DE] bg-white shadow-sm flex-shrink-0">
                      {modalImagePreview ? (
                        <img
                          src={modalImagePreview}
                          alt="Avatar"
                          className="object-cover w-full h-full"
                        />
                      ) : (
                        <div className="w-full h-full bg-pastel-purple text-[#3B0764] flex items-center justify-center font-bold text-xl">
                          {(modalName || currentUser?.email || 'U').charAt(0).toUpperCase()}
                        </div>
                      )}
                      <label className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 flex flex-col items-center justify-center text-white text-[9px] font-bold cursor-pointer transition-opacity">
                        <Camera size={14} className="mb-0.5" />
                        Alterar
                        <input
                          type="file"
                          accept="image/*"
                          onChange={handleModalAvatarChange}
                          className="hidden"
                        />
                      </label>
                    </div>
                    <div className="text-left">
                      <p className="text-xs font-bold text-[#18181B]">Foto de Perfil</p>
                      <p className="text-[10px] text-[#6B6D76] mt-0.5">
                        PNG, JPG ou WEBP até 5MB.
                      </p>
                      {modalImageFile && (
                        <span className="inline-block mt-1 px-2 py-0.5 bg-pastel-ochre text-[#451A03] text-[9px] font-bold rounded-full border border-[#E5C294]">
                          Nova foto selecionada
                        </span>
                      )}
                    </div>
                  </div>

                  <div className="space-y-3">
                    <div className="space-y-1 text-left">
                      <label className="text-[11px] font-bold text-[#6B6D76] uppercase tracking-wider">
                        Nome Completo
                      </label>
                      <input
                        type="text"
                        required
                        value={modalName}
                        onChange={(e) => setModalName(e.target.value)}
                        placeholder="Seu nome"
                        className="w-full px-4 py-2 text-xs rounded-xl border border-[#EFE8DE] bg-white outline-none font-medium focus:border-[#18181B] transition-all"
                      />
                    </div>

                    <div className="space-y-1 text-left">
                      <label className="text-[11px] font-bold text-[#6B6D76] uppercase tracking-wider">
                        Telefone
                      </label>
                      <input
                        type="text"
                        value={modalPhone}
                        onChange={(e) => setModalPhone(e.target.value)}
                        placeholder="(00) 00000-0000"
                        className="w-full px-4 py-2 text-xs rounded-xl border border-[#EFE8DE] bg-white outline-none font-medium focus:border-[#18181B] transition-all"
                      />
                    </div>

                    <div className="space-y-1 text-left">
                      <label className="text-[11px] font-bold text-[#6B6D76] uppercase tracking-wider">
                        E-mail
                      </label>
                      <input
                        type="email"
                        disabled
                        value={currentUser?.email || ''}
                        className="w-full px-4 py-2 text-xs rounded-xl border border-[#EFE8DE] bg-neutral-50 text-neutral-400 font-medium cursor-not-allowed"
                      />
                    </div>
                  </div>

                  {/* Alterar Senha */}
                  <div className="border-t border-[#EFE8DE] pt-4 space-y-3">
                    <label className="flex items-center space-x-2 cursor-pointer select-none">
                      <input
                        type="checkbox"
                        checked={changeModalPasswordChecked}
                        onChange={(e) => setChangeModalPasswordChecked(e.target.checked)}
                        className="rounded border-neutral-300 text-[#18181B] focus:ring-[#18181B] w-3.5 h-3.5"
                      />
                      <span className="text-xs font-semibold text-[#18181B]">Desejo alterar minha senha</span>
                    </label>

                    {changeModalPasswordChecked && (
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        <div className="space-y-1 text-left">
                          <label className="text-[10px] font-bold text-[#6B6D76] uppercase tracking-wider">
                            Nova Senha
                          </label>
                          <div className="relative">
                            <input
                              type={showModalPassword ? 'text' : 'password'}
                              value={modalPassword}
                              onChange={(e) => setModalPassword(e.target.value)}
                              placeholder="Mínimo 6 dígitos"
                              className="w-full pl-3 pr-8 py-2 text-xs rounded-xl border border-[#EFE8DE] bg-white outline-none font-medium focus:border-[#18181B]"
                            />
                            <button
                              type="button"
                              onClick={() => setShowModalPassword(!showModalPassword)}
                              className="absolute inset-y-0 right-0 flex items-center pr-2.5 text-[#9E9FA8] hover:text-[#18181B]"
                            >
                              {showModalPassword ? <EyeOff size={13} /> : <Eye size={13} />}
                            </button>
                          </div>
                        </div>

                        <div className="space-y-1 text-left">
                          <label className="text-[10px] font-bold text-[#6B6D76] uppercase tracking-wider">
                            Confirmar
                          </label>
                          <div className="relative">
                            <input
                              type={showModalConfirmPassword ? 'text' : 'password'}
                              value={modalConfirmPassword}
                              onChange={(e) => setModalConfirmPassword(e.target.value)}
                              placeholder="Repita a senha"
                              className="w-full pl-3 pr-8 py-2 text-xs rounded-xl border border-[#EFE8DE] bg-white outline-none font-medium focus:border-[#18181B]"
                            />
                            <button
                              type="button"
                              onClick={() => setShowModalConfirmPassword(!showModalConfirmPassword)}
                              className="absolute inset-y-0 right-0 flex items-center pr-2.5 text-[#9E9FA8] hover:text-[#18181B]"
                            >
                              {showModalConfirmPassword ? <EyeOff size={13} /> : <Eye size={13} />}
                            </button>
                          </div>
                        </div>
                      </div>
                    )}
                  </div>

                  {/* Mensagens de Feedback */}
                  {modalErrorMsg && (
                    <div className="p-3 rounded-xl bg-rose-50 text-rose-800 border border-rose-200 text-xs text-left">
                      <p className="font-bold">⚠️ Erro</p>
                      <p>{modalErrorMsg}</p>
                    </div>
                  )}
                  {modalSuccessMsg && (
                    <div className="p-3 rounded-xl bg-emerald-50 text-emerald-800 border border-emerald-200 text-xs text-left">
                      <p>✅ {modalSuccessMsg}</p>
                    </div>
                  )}

                  <button
                    type="submit"
                    disabled={isModalSaving}
                    className="w-full py-2.5 px-5 rounded-full bg-[#18181B] hover:bg-black text-white text-xs font-semibold shadow-sm transition-all active:scale-[0.99] flex items-center justify-center gap-2"
                  >
                    {isModalSaving ? (
                      <>
                        <RefreshCw size={14} className="animate-spin" /> Salvando...
                      </>
                    ) : (
                      <>
                        <Check size={14} /> Salvar Alterações
                      </>
                    )}
                  </button>
                </form>
              </motion.div>
            </div>
          )}
        </AnimatePresence>

      </div>
    </DashboardContext.Provider>
  );
};

export default Dashboard;
