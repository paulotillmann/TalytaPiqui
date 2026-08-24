import React, { useState, useEffect, useContext } from 'react';
import { motion } from 'framer-motion';
import { supabase } from '../supabaseClient';
import { DashboardContext } from '../DashboardContext';
import {
  Settings,
  SlidersHorizontal,
  Lock,
  EyeOff,
  Eye,
  RefreshCw,
  Camera,
  User,
  Trash2,
  Check,
  Search,
  UserCheck,
  UserX,
  X
} from 'lucide-react';

const ConfiguracoesTab: React.FC = () => {
  const ctx = useContext(DashboardContext)!;
  const { A, currentUser, refreshProfile } = ctx;

  // Sub-abas locais (Meu Perfil ou Segurança)
  const [activeSection, setActiveSection] = useState<'geral' | 'seguranca'>('geral');

  // Estados do Meu Perfil
  const [profileName, setProfileName] = useState(currentUser?.nome || '');
  const [profilePhone, setProfilePhone] = useState(currentUser?.celular || '');
  const [profilePassword, setProfilePassword] = useState('');
  const [profileConfirmPassword, setProfileConfirmPassword] = useState('');
  const [showProfilePassword, setShowProfilePassword] = useState(false);
  const [showProfileConfirmPassword, setShowProfileConfirmPassword] = useState(false);
  const [isProfileSaving, setIsProfileSaving] = useState(false);
  const [profileImageFile, setProfileImageFile] = useState<File | null>(null);
  const [profileImagePreview, setProfileImagePreview] = useState<string | null>(currentUser?.foto_url || null);
  const [changePasswordChecked, setChangePasswordChecked] = useState(false);

  // Estados de feedback
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  // Sincronizar dados do perfil quando currentUser mudar
  useEffect(() => {
    if (currentUser) {
      setProfileName(currentUser.nome || '');
      setProfilePhone(currentUser.celular || '');
      setProfileImagePreview(currentUser.foto_url || null);
    }
  }, [currentUser]);

  // Estados de Gestão de Usuários
  const [usersList, setUsersList] = useState<any[]>([]);
  const [usersSearch, setUsersSearch] = useState('');
  const [isUsersLoading, setIsUsersLoading] = useState(false);

  const fetchUsers = async () => {
    setIsUsersLoading(true);
    try {
      const { data, error } = await supabase
        .from('usuarios')
        .select('*')
        .order('nome', { ascending: true });
      if (error) throw error;
      setUsersList(data || []);
    } catch (err) {
      console.error('Erro ao buscar usuários:', err);
    } finally {
      setIsUsersLoading(false);
    }
  };

  useEffect(() => {
    if (activeSection === 'seguranca') {
      fetchUsers();
    }
  }, [activeSection]);

  const handleAvatarChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      const file = e.target.files[0];
      setProfileImageFile(file);
      setProfileImagePreview(URL.createObjectURL(file));
    }
  };

  const handleUpdateProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsProfileSaving(true);
    setErrorMsg(null);
    setSuccessMsg(null);

    try {
      let finalFotoUrl = currentUser?.foto_url;

      if (profileImageFile && currentUser) {
        const fileExt = profileImageFile.name.split('.').pop();
        const fileName = `${currentUser.id}_${Date.now()}.${fileExt}`;
        const filePath = `${currentUser.id}/${fileName}`;

        const { error: uploadError } = await supabase.storage
          .from('avatars')
          .upload(filePath, profileImageFile, { upsert: true });

        if (uploadError) throw new Error(`Erro no upload da imagem: ${uploadError.message}`);

        const { data: urlData } = supabase.storage
          .from('avatars')
          .getPublicUrl(filePath);

        finalFotoUrl = urlData.publicUrl;
      }

      const { error: updateError } = await supabase
        .from('usuarios')
        .update({
          nome: profileName,
          celular: profilePhone,
          foto_url: finalFotoUrl,
          updated_at: new Date().toISOString()
        })
        .eq('id', currentUser.id);

      if (updateError) throw updateError;

      if (changePasswordChecked && profilePassword) {
        if (profilePassword !== profileConfirmPassword) {
          throw new Error('As senhas digitadas não coincidem.');
        }
        if (profilePassword.length < 6) {
          throw new Error('A senha deve ter pelo menos 6 caracteres.');
        }

        const { error: passwordError } = await supabase.auth.updateUser({
          password: profilePassword
        });

        if (passwordError) throw passwordError;
        setProfilePassword('');
        setProfileConfirmPassword('');
        setChangePasswordChecked(false);
      }

      setSuccessMsg('Perfil atualizado com sucesso!');
      await refreshProfile();
    } catch (err: any) {
      console.error(err);
      let msg = err.message || 'Erro ao atualizar perfil.';
      if (msg.includes('New password should be different from the old password')) {
        msg = 'A nova senha deve ser diferente da sua senha atual.';
      }
      setErrorMsg(msg);
    } finally {
      setIsProfileSaving(false);
    }
  };

  const handleToggleApproval = async (userId: string, currentStatus: boolean) => {
    if (userId === currentUser?.id) {
      setErrorMsg('Você não pode revogar sua própria permissão de acesso.');
      return;
    }
    setErrorMsg(null);
    setSuccessMsg(null);
    try {
      const { error } = await supabase
        .from('usuarios')
        .update({ aprovado: !currentStatus })
        .eq('id', userId);
      if (error) throw error;
      setSuccessMsg(`Status de permissão atualizado com sucesso!`);
      fetchUsers();
    } catch (err: any) {
      console.error(err);
      setErrorMsg(err.message || 'Erro ao alterar permissão.');
    }
  };

  const handleToggleRole = async (userId: string, currentRole: string) => {
    if (userId === currentUser?.id) {
      setErrorMsg('Você não pode alterar sua própria regra de acesso.');
      return;
    }
    setErrorMsg(null);
    setSuccessMsg(null);
    const newRole = currentRole === 'admin' ? 'usuario' : 'admin';
    try {
      const { error } = await supabase
        .from('usuarios')
        .update({ regra: newRole })
        .eq('id', userId);
      if (error) throw error;
      setSuccessMsg(`Cargo do usuário atualizado para ${newRole === 'admin' ? 'Administrador' : 'Usuário'}!`);
      fetchUsers();
    } catch (err: any) {
      console.error(err);
      setErrorMsg(err.message || 'Erro ao alterar cargo.');
    }
  };

  const handleDeleteUser = async (userId: string) => {
    if (userId === currentUser?.id) {
      setErrorMsg('Você não pode excluir a sua própria conta.');
      return;
    }
    if (!window.confirm('Tem certeza que deseja excluir permanentemente este usuário?')) {
      return;
    }
    setErrorMsg(null);
    setSuccessMsg(null);
    try {
      const { error } = await supabase
        .from('usuarios')
        .delete()
        .eq('id', userId);
      if (error) throw error;
      setSuccessMsg('Usuário excluído com sucesso.');
      fetchUsers();
    } catch (err: any) {
      console.error(err);
      setErrorMsg(err.message || 'Erro ao excluir usuário.');
    }
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 15 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -15 }}
      transition={{ duration: 0.4 }}
      className="space-y-4 text-left"
    >
      <div className="space-y-0.5">
        <h1 className={`text-2xl sm:text-3xl font-bold tracking-tight ${A.textPrimary} flex items-center gap-3`}>
          <div className="w-8 h-8 rounded-full bg-[#18181B] text-white flex items-center justify-center flex-shrink-0">
            <Settings size={16} />
          </div>
          Configurações do Sistema
        </h1>
        <p className={`text-xs sm:text-sm ${A.textMuted}`}>
          Gerencie as preferências da sua conta, perfil pessoal e permissões de segurança.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Menu de Configurações */}
        <div className="lg:col-span-3 flex flex-col gap-2">
          {[
            { id: 'geral', label: 'Meu Perfil', icon: SlidersHorizontal, desc: 'Editar suas informações', disabled: false },
            { 
              id: 'seguranca', 
              label: 'Segurança', 
              icon: Lock, 
              desc: 'Controle de acessos', 
              disabled: currentUser?.regra !== 'admin' 
            }
          ].map((sec) => {
            const Icon = sec.icon;
            const isActive = activeSection === sec.id;
            return (
              <button
                key={sec.id}
                onClick={() => !sec.disabled && setActiveSection(sec.id as any)}
                disabled={sec.disabled}
                className={`flex items-center gap-3 p-3.5 rounded-2xl border text-left transition-all ${
                  sec.disabled
                    ? 'opacity-40 cursor-not-allowed border-transparent'
                    : isActive
                    ? 'bg-brand-purple border-brand-purple text-white shadow-md shadow-brand-purple/20'
                    : `${A.card} ${A.bgHover} hover:border-brand-purple/30`
                }`}
              >
                <div className={`p-2 rounded-xl ${isActive ? 'bg-white/20 text-white' : 'bg-brand-purple/10 text-brand-purple'}`}>
                  <Icon size={18} />
                </div>
                <div>
                  <p className={`text-xs font-bold ${isActive ? 'text-white' : A.textPrimary}`}>{sec.label}</p>
                  <p className={`text-[9px] mt-0.5 ${isActive ? 'text-purple-100' : A.textMuted}`}>{sec.desc}</p>
                </div>
              </button>
            );
          })}
        </div>

        {/* Painel da Seção Ativa */}
        <div className="lg:col-span-9">
          {activeSection === 'geral' && (
            <div className={`border ${A.card} rounded-[24px] p-6 shadow-sm space-y-6`}>
              <div>
                <h2 className={`font-bold text-xl ${A.textPrimary}`}>Meu Perfil</h2>
                <p className={`text-xs ${A.textMuted} mt-1`}>
                  Atualize suas informações pessoais, senha e foto de perfil.
                </p>
              </div>

              <form onSubmit={handleUpdateProfile} className="space-y-6">
                {/* Upload de Avatar */}
                <div className="flex flex-col items-center sm:flex-row gap-5 border-b pb-6 border-slate-200 dark:border-slate-700">
                  <div className="relative group w-24 h-24 rounded-full overflow-hidden border-2 border-brand-purple shadow-md">
                    {profileImagePreview ? (
                      <img
                        src={profileImagePreview}
                        alt="Avatar Preview"
                        className="object-cover w-full h-full"
                      />
                    ) : (
                      <div className="w-full h-full bg-brand-purple/10 text-brand-purple flex items-center justify-center font-bold text-2xl">
                        {(profileName || currentUser?.email || 'U').charAt(0).toUpperCase()}
                      </div>
                    )}
                    <label className="absolute inset-0 bg-black/50 opacity-0 group-hover:opacity-100 flex flex-col items-center justify-center text-white text-[9px] font-bold cursor-pointer transition-opacity">
                      <Camera size={18} className="mb-1" />
                      Alterar Foto
                      <input
                        type="file"
                        accept="image/*"
                        onChange={handleAvatarChange}
                        className="hidden"
                      />
                    </label>
                  </div>
                  <div className="text-center sm:text-left space-y-1">
                    <p className={`text-sm font-bold ${A.textPrimary}`}>Foto de Perfil</p>
                    <p className={`text-xs ${A.textMuted}`}>
                      Formatos aceitos: PNG, JPG ou WEBP. Tamanho máximo: 5MB.
                    </p>
                    {profileImageFile && (
                      <span className="inline-block mt-1 px-2 py-0.5 bg-brand-purple/10 text-brand-purple text-[10px] font-bold rounded">
                        Nova imagem selecionada
                      </span>
                    )}
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {/* Nome */}
                  <div className="space-y-1 text-left">
                    <label className={`text-[10px] font-bold uppercase tracking-wider ${A.textMuted}`}>
                      Nome Completo
                    </label>
                    <div className="relative">
                      <span className="absolute inset-y-0 left-0 flex items-center pl-3 text-[#64748B]">
                        <User size={16} />
                      </span>
                      <input
                        type="text"
                        required
                        value={profileName}
                        onChange={(e) => setProfileName(e.target.value)}
                        placeholder="Seu nome"
                        className={`w-full pl-9 pr-4 py-2.5 text-sm rounded-xl border outline-none font-medium transition-all ${A.inputText}`}
                      />
                    </div>
                  </div>

                  {/* Telefone */}
                  <div className="space-y-1 text-left">
                    <label className={`text-[10px] font-bold uppercase tracking-wider ${A.textMuted}`}>
                      Telefone
                    </label>
                    <div className="relative">
                      <span className="absolute inset-y-0 left-0 flex items-center pl-3 text-[#64748B]">
                        <SlidersHorizontal size={16} />
                      </span>
                      <input
                        type="text"
                        value={profilePhone}
                        onChange={(e) => setProfilePhone(e.target.value)}
                        placeholder="(00) 00000-0000"
                        className={`w-full pl-9 pr-4 py-2.5 text-sm rounded-xl border outline-none font-medium transition-all ${A.inputText}`}
                      />
                    </div>
                  </div>

                  {/* E-mail (Somente Leitura) */}
                  <div className="space-y-1 text-left md:col-span-2">
                    <label className={`text-[10px] font-bold uppercase tracking-wider ${A.textMuted}`}>
                      E-mail (Não pode ser alterado)
                    </label>
                    <input
                      type="email"
                      disabled
                      value={currentUser?.email || ''}
                      className={`w-full px-4 py-2.5 text-sm rounded-xl border outline-none font-medium opacity-50 cursor-not-allowed ${A.inputText}`}
                    />
                  </div>
                </div>

                {/* Alterar Senha */}
                <div className="border-t pt-5 border-slate-200 dark:border-slate-700 space-y-4">
                  <label className="flex items-center space-x-2 cursor-pointer select-none">
                    <input
                      type="checkbox"
                      checked={changePasswordChecked}
                      onChange={(e) => setChangePasswordChecked(e.target.checked)}
                      className="rounded border-gray-300 text-brand-purple focus:ring-brand-purple w-4 h-4"
                    />
                    <span className={`text-sm font-bold ${A.textPrimary}`}>Desejo alterar minha senha de acesso</span>
                  </label>

                  {changePasswordChecked && (
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4 animate-fadeIn">
                      {/* Nova Senha */}
                      <div className="space-y-1 text-left">
                        <label className={`text-[10px] font-bold uppercase tracking-wider ${A.textMuted}`}>
                          Nova Senha
                        </label>
                        <div className="relative">
                          <span className="absolute inset-y-0 left-0 flex items-center pl-3 text-[#64748B]">
                            <Lock size={16} />
                          </span>
                          <input
                            type={showProfilePassword ? 'text' : 'password'}
                            value={profilePassword}
                            onChange={(e) => setProfilePassword(e.target.value)}
                            placeholder="Mínimo 6 caracteres"
                            autoComplete="new-password"
                            className={`w-full pl-9 pr-9 py-2.5 text-sm rounded-xl border outline-none font-medium transition-all ${A.inputText}`}
                          />
                          <button
                            type="button"
                            onClick={() => setShowProfilePassword(!showProfilePassword)}
                            className="absolute inset-y-0 right-0 flex items-center pr-3 text-[#64748B] hover:text-brand-purple"
                          >
                            {showProfilePassword ? <EyeOff size={16} /> : <Eye size={16} />}
                          </button>
                        </div>
                      </div>

                      {/* Confirmar Senha */}
                      <div className="space-y-1 text-left">
                        <label className={`text-[10px] font-bold uppercase tracking-wider ${A.textMuted}`}>
                          Confirmar Nova Senha
                        </label>
                        <div className="relative">
                          <span className="absolute inset-y-0 left-0 flex items-center pl-3 text-[#64748B]">
                            <Lock size={16} />
                          </span>
                          <input
                            type={showProfileConfirmPassword ? 'text' : 'password'}
                            value={profileConfirmPassword}
                            onChange={(e) => setProfileConfirmPassword(e.target.value)}
                            placeholder="Repita a nova senha"
                            autoComplete="new-password"
                            className={`w-full pl-9 pr-9 py-2.5 text-sm rounded-xl border outline-none font-medium transition-all ${A.inputText}`}
                          />
                          <button
                            type="button"
                            onClick={() => setShowProfileConfirmPassword(!showProfileConfirmPassword)}
                            className="absolute inset-y-0 right-0 flex items-center pr-3 text-[#64748B] hover:text-brand-purple"
                          >
                            {showProfileConfirmPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                          </button>
                        </div>
                      </div>
                    </div>
                  )}
                </div>

                {/* Feedbacks locais */}
                {errorMsg && (
                  <div className="p-4 rounded-xl bg-rose-50 text-rose-700 border border-rose-100 text-xs text-left">
                    <p className="font-bold">⚠️ Erro</p>
                    <p>{errorMsg}</p>
                  </div>
                )}
                {successMsg && (
                  <div className="p-4 rounded-xl bg-emerald-50 text-emerald-800 border border-emerald-100 text-xs text-left">
                    <p>✅ {successMsg}</p>
                  </div>
                )}

                <button
                  type="submit"
                  disabled={isProfileSaving}
                  className="flex items-center gap-2 bg-brand-purple hover:bg-brand-purpleDark text-white py-2.5 px-5 rounded-xl font-semibold shadow-md transition-all active:scale-[0.98] cursor-pointer"
                >
                  {isProfileSaving ? (
                    <>
                      <RefreshCw size={16} className="animate-spin" /> Salvando...
                    </>
                  ) : (
                    <>
                      <Check size={16} /> Salvar Alterações
                    </>
                  )}
                </button>
              </form>
            </div>
          )}

          {activeSection === 'seguranca' && (
            <div className={`border ${A.card} rounded-[24px] p-6 shadow-sm space-y-6`}>
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b pb-4 border-slate-200 dark:border-slate-700">
                <div>
                  <h2 className={`font-bold text-xl ${A.textPrimary}`}>Gestão de Usuários</h2>
                  <p className={`text-xs ${A.textMuted} mt-1`}>
                    Gerencie permissões de acesso e atribua cargos de administrador para o sistema.
                  </p>
                </div>
                {/* Busca rápida */}
                <div className="relative w-full sm:w-64">
                  <span className="absolute inset-y-0 left-0 flex items-center pl-3 text-[#64748B]">
                    <Search size={16} />
                  </span>
                  <input
                    type="text"
                    value={usersSearch}
                    onChange={(e) => setUsersSearch(e.target.value)}
                    placeholder="Buscar usuários..."
                    className={`w-full pl-9 pr-10 py-2 text-xs rounded-full border outline-none ${A.inputText}`}
                  />
                  {usersSearch && (
                    <button
                      type="button"
                      onClick={() => setUsersSearch('')}
                      className="absolute inset-y-0 right-0 flex items-center pr-3.5 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 transition-colors"
                      title="Limpar pesquisa"
                    >
                      <X size={14} />
                    </button>
                  )}
                </div>
              </div>

              {/* Feedbacks de ações */}
              {errorMsg && (
                <div className="p-3 rounded-xl bg-rose-50 text-rose-700 border border-rose-100 text-xs">
                  {errorMsg}
                </div>
              )}
              {successMsg && (
                <div className="p-3 rounded-xl bg-emerald-50 text-emerald-800 border border-emerald-100 text-xs">
                  {successMsg}
                </div>
              )}

              {/* Tabela de Usuários */}
              <div className={`border ${A.border} rounded-2xl overflow-hidden`}>
                {isUsersLoading ? (
                  <div className="p-12 text-center">
                    <RefreshCw size={24} className="animate-spin text-brand-purple mx-auto mb-2" />
                    <p className={`text-xs ${A.textMuted}`}>Carregando lista de usuários...</p>
                  </div>
                ) : (
                  <div className="overflow-x-auto">
                    <table className="w-full text-left border-collapse text-xs">
                      <thead>
                        <tr className={`border-b ${A.border} ${A.tableHeader}`}>
                          <th className="p-3 font-bold uppercase tracking-wider text-xs">Usuário</th>
                          <th className="p-3 font-bold uppercase tracking-wider text-xs">E-mail</th>
                          <th className="p-3 font-bold uppercase tracking-wider text-xs">Acesso</th>
                          <th className="p-3 font-bold uppercase tracking-wider text-xs">Cargo</th>
                          <th className="p-3 font-bold uppercase tracking-wider text-xs text-center">Ações</th>
                        </tr>
                      </thead>
                      <tbody>
                        {usersList
                          .filter((u) => {
                            const query = usersSearch.toLowerCase();
                            return (
                              (u.nome && u.nome.toLowerCase().includes(query)) ||
                              (u.email && u.email.toLowerCase().includes(query))
                            );
                          })
                          .map((u) => {
                            const isMe = u.id === currentUser?.id;
                            return (
                              <tr key={u.id} className={`border-b ${A.border} ${A.tableRowHover} transition-colors`}>
                                <td className="p-3 flex items-center gap-3">
                                  {u.foto_url ? (
                                    <img
                                      src={u.foto_url}
                                      alt="Avatar"
                                      className="w-8 h-8 rounded-full object-cover border border-brand-purple/50"
                                    />
                                  ) : (
                                    <div className="w-8 h-8 rounded-full bg-brand-purple/10 text-brand-purple font-bold flex items-center justify-center text-xs">
                                      {(u.nome || u.email || 'U').charAt(0).toUpperCase()}
                                    </div>
                                  )}
                                  <div>
                                    <p className={`font-bold ${A.textPrimary} flex items-center gap-1`}>
                                      {u.nome || 'Sem nome'}
                                      {isMe && (
                                        <span className="px-1.5 py-0.5 bg-blue-100 text-blue-800 text-[8px] font-bold rounded">
                                          Você
                                        </span>
                                      )}
                                    </p>
                                    <p className={`text-[10px] ${A.textMuted}`}>{u.celular || 'Sem celular'}</p>
                                  </div>
                                </td>
                                <td className="p-3 opacity-90">{u.email}</td>
                                <td className="p-3">
                                  <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[9px] font-bold ${
                                    u.aprovado 
                                      ? 'bg-emerald-50 text-emerald-700 dark:bg-emerald-500/10 dark:text-emerald-400' 
                                      : 'bg-rose-50 text-rose-700 dark:bg-rose-500/10 dark:text-rose-400'
                                  }`}>
                                    {u.aprovado ? 'Acesso Liberado' : 'Sem Acesso'}
                                  </span>
                                </td>
                                <td className="p-3">
                                  <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[9px] font-bold ${
                                    u.regra === 'admin' 
                                      ? 'bg-purple-50 text-purple-700 dark:bg-purple-500/10 dark:text-purple-400' 
                                      : 'bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-400'
                                  }`}>
                                    {u.regra === 'admin' ? 'Administrador' : 'Usuário'}
                                  </span>
                                </td>
                                <td className="p-3">
                                  <div className="flex items-center justify-center gap-2">
                                    {/* Toggle Acesso */}
                                    <button
                                      onClick={() => handleToggleApproval(u.id, u.aprovado)}
                                      disabled={isMe}
                                      title={u.aprovado ? 'Bloquear Acesso' : 'Liberar Acesso'}
                                      className={`p-1.5 rounded-lg border transition-all cursor-pointer ${
                                        isMe 
                                          ? 'opacity-30 cursor-not-allowed border-transparent' 
                                          : u.aprovado
                                          ? 'border-rose-100 text-rose-600 hover:bg-rose-50 dark:border-rose-900/30 dark:hover:bg-rose-950/20'
                                          : 'border-emerald-100 text-emerald-600 hover:bg-emerald-50 dark:border-emerald-900/30 dark:hover:bg-emerald-950/20'
                                      }`}
                                    >
                                      {u.aprovado ? <UserX size={14} /> : <UserCheck size={14} />}
                                    </button>

                                    {/* Toggle Cargo */}
                                    <button
                                      onClick={() => handleToggleRole(u.id, u.regra)}
                                      disabled={isMe}
                                      title={u.regra === 'admin' ? 'Tornar Usuário' : 'Tornar Admin'}
                                      className={`p-1.5 rounded-lg border transition-all cursor-pointer ${
                                        isMe 
                                          ? 'opacity-30 cursor-not-allowed border-transparent' 
                                          : 'border-slate-100 text-brand-purple hover:bg-purple-50 dark:border-slate-700/50 dark:hover:bg-purple-950/10'
                                      }`}
                                    >
                                      <Lock size={14} />
                                    </button>

                                    {/* Excluir */}
                                    <button
                                      onClick={() => handleDeleteUser(u.id)}
                                      disabled={isMe}
                                      title="Excluir Usuário"
                                      className={`p-1.5 rounded-lg border border-slate-100 text-rose-500 hover:bg-rose-50 hover:border-rose-100 dark:border-slate-700/50 dark:hover:bg-rose-950/10 cursor-pointer ${
                                        isMe ? 'opacity-30 cursor-not-allowed' : ''
                                      }`}
                                    >
                                      <Trash2 size={14} />
                                    </button>
                                  </div>
                                </td>
                              </tr>
                            );
                          })}
                        {usersList.length === 0 && (
                          <tr>
                            <td colSpan={5} className="p-8 text-center text-xs opacity-60">
                              Nenhum usuário cadastrado.
                            </td>
                          </tr>
                        )}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
      </div>
    </motion.div>
  );
};

export default ConfiguracoesTab;
