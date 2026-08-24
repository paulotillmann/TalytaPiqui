import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Mail, Lock, Eye, EyeOff, User, Phone, ArrowLeft, CheckCircle2, XCircle, AlertCircle, X } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { supabase } from './supabaseClient';

interface LoginPageProps {
  onLoginSuccess: () => void;
}

const LoginPage: React.FC<LoginPageProps> = ({ onLoginSuccess }) => {
  const navigate = useNavigate();
  const [view, setView] = useState<'login' | 'signup' | 'forgot' | 'forgot-success'>('login');
  const [isLoading, setIsLoading] = useState(false);

  // Efeito para redirecionar se o usuário já estiver logado e aprovado
  useEffect(() => {
    const checkSession = async () => {
      const { data: { session } } = await supabase.auth.getSession();
      if (session) {
        const { data: profile } = await supabase
          .from('usuarios')
          .select('aprovado')
          .eq('id', session.user.id)
          .single();
        if (profile && profile.aprovado) {
          navigate('/');
        }
      }
    };
    checkSession();
  }, [navigate]);

  // Estado do Modal de Aviso Customizado
  const [modal, setModal] = useState<{
    isOpen: boolean;
    title: string;
    message: string;
    type: 'success' | 'error' | 'info';
    onConfirm?: () => void;
  }>({
    isOpen: false,
    title: '',
    message: '',
    type: 'info',
  });

  const showAlert = (title: string, message: string, type: 'success' | 'error' | 'info', onConfirm?: () => void) => {
    setModal({
      isOpen: true,
      title,
      message,
      type,
      onConfirm,
    });
  };

  // Estados do Login
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(false);

  // Estados do Cadastro
  const [signUpName, setSignUpName] = useState('');
  const [signUpPhone, setSignUpPhone] = useState('');
  const [signUpEmail, setSignUpEmail] = useState('');
  const [signUpPassword, setSignUpPassword] = useState('');
  const [signUpConfirmPassword, setSignUpConfirmPassword] = useState('');
  const [showSignUpPassword, setShowSignUpPassword] = useState(false);
  const [showSignUpConfirmPassword, setShowSignUpConfirmPassword] = useState(false);
  const [acceptTerms, setAcceptTerms] = useState(false);

  // Estados de Esqueceu a Senha
  const [forgotEmail, setForgotEmail] = useState('');

  // Formatar Telefone automaticamente
  const handlePhoneChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const rawVal = e.target.value;
    const clean = rawVal.replace(/\D/g, '');
    let formatted = clean;
    if (clean.length > 2) {
      formatted = `(${clean.slice(0, 2)}) ${clean.slice(2)}`;
    }
    if (clean.length > 7) {
      formatted = `(${clean.slice(0, 2)}) ${clean.slice(2, 7)}-${clean.slice(7, 11)}`;
    }
    setSignUpPhone(formatted);
  };

  const handleLoginSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);
    try {
      const { data, error } = await supabase.auth.signInWithPassword({
        email,
        password,
      });

      if (error) {
        showAlert('Erro de Acesso', error.message, 'error');
        setIsLoading(false);
        return;
      }

      // Buscar se está aprovado
      const { data: profile, error: profileError } = await supabase
        .from('usuarios')
        .select('aprovado')
        .eq('id', data.user?.id)
        .single();

      if (profileError || !profile) {
        await supabase.auth.signOut();
        showAlert(
          'Perfil Não Encontrado',
          'Não encontramos o seu perfil de usuário no sistema. Se acabou de se cadastrar, aguarde a criação do perfil.',
          'error'
        );
        setIsLoading(false);
        return;
      }

      if (!profile.aprovado) {
        await supabase.auth.signOut();
        showAlert(
          'Acesso Pendente',
          'Sua conta foi cadastrada, mas ainda está sob análise de aprovação. Entre em contato para liberação.',
          'info'
        );
        setIsLoading(false);
        return;
      }

      // Login bem sucedido
      onLoginSuccess();
      navigate('/');
    } catch (err: any) {
      console.error(err);
      showAlert('Erro de Conexão', 'Ocorreu um erro ao conectar ao servidor.', 'error');
    } finally {
      setIsLoading(false);
    }
  };

  const handleSignUpSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (signUpPassword !== signUpConfirmPassword) {
      showAlert('Erro de Senha', 'As senhas digitadas não coincidem.', 'error');
      return;
    }
    if (!acceptTerms) {
      showAlert(
        'Termos Obrigatórios',
        'Você precisa aceitar os Termos de Serviço para prosseguir.',
        'info'
      );
      return;
    }
    setIsLoading(true);

    try {
      const { data, error } = await supabase.auth.signUp({
        email: signUpEmail,
        password: signUpPassword,
        options: {
          data: {
            nome: signUpName,
            celular: signUpPhone,
          },
        },
      });

      if (error) {
        showAlert('Erro no Cadastro', error.message, 'error');
        setIsLoading(false);
        return;
      }

      showAlert(
        'Cadastro Realizado!',
        'Sua conta foi criada com sucesso e está sob análise. Você receberá permissão de acesso em breve.',
        'success',
        () => {
          setView('login');
          setSignUpName('');
          setSignUpPhone('');
          setSignUpEmail('');
          setSignUpPassword('');
          setSignUpConfirmPassword('');
          setAcceptTerms(false);
        }
      );
    } catch (err: any) {
      console.error(err);
      showAlert('Erro no Cadastro', 'Ocorreu um erro ao cadastrar sua conta.', 'error');
    } finally {
      setIsLoading(false);
    }
  };

  const handleForgotSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);
    try {
      const { error } = await supabase.auth.resetPasswordForEmail(forgotEmail, {
        redirectTo: window.location.origin,
      });

      if (error) {
        showAlert('Erro de Recuperação', error.message, 'error');
        setIsLoading(false);
        return;
      }

      setView('forgot-success');
    } catch (err: any) {
      console.error(err);
      showAlert('Erro de Conexão', 'Ocorreu um erro ao conectar ao servidor.', 'error');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#FAF7F2] font-sans antialiased text-[#18181B] flex items-center justify-center p-4 md:p-8">
      
      {/* CARD PRINCIPAL DE LOGIN — Luxury Pastel */}
      <div className="w-full max-w-[1360px] bg-white border border-[#EFE8DE] rounded-[28px] shadow-[0_10px_40px_-10px_rgba(0,0,0,0.06)] overflow-hidden flex flex-col md:flex-row min-h-[580px] transition-all duration-300">
        
        {/* COLUNA ESQUERDA: Formulários */}
        <div className="w-full md:w-[390px] lg:w-[410px] shrink-0 p-6 sm:p-8 lg:p-10 flex flex-col justify-between bg-white z-10">
          
          {/* Logo & Marca Centralizada */}
          <div>
            <div className="flex justify-center mb-6">
              <img
                src="/import/logo_talytaPiqui_.png"
                alt="Talyta Piqui Semi Joias"
                className="w-28 h-28 object-contain"
              />
            </div>

            <AnimatePresence mode="wait">
              {view === 'login' && (
                <motion.div
                  key="login"
                  initial={{ opacity: 0, x: -15 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: 15 }}
                  transition={{ duration: 0.2 }}
                  className="space-y-5"
                >
                  <div className="space-y-1">
                    <h2 className="text-2xl font-bold tracking-tight text-[#18181B]">
                      Entrar no Sistema
                    </h2>
                    <p className="text-xs text-[#6B6D76]">
                      Insira suas credenciais para gerenciar consórcios e clientes.
                    </p>
                  </div>

                  <form onSubmit={handleLoginSubmit} className="space-y-3.5">
                    {/* E-mail */}
                    <div className="space-y-1">
                      <label className="text-[11px] font-bold uppercase tracking-wider text-[#6B6D76]">
                        E-mail
                      </label>
                      <div className="relative">
                        <span className="absolute inset-y-0 left-0 flex items-center pl-3.5 text-[#9E9FA8]">
                          <Mail size={15} />
                        </span>
                        <input
                          type="email"
                          required
                          value={email}
                          onChange={(e) => setEmail(e.target.value)}
                          placeholder="seu.email@exemplo.com"
                          className="w-full pl-10 pr-4 py-2.5 rounded-full border border-[#EFE8DE] bg-[#FAF7F2]/50 text-xs font-medium text-[#18181B] outline-none focus:border-[#18181B] focus:bg-white transition-all placeholder:text-[#9E9FA8]"
                        />
                      </div>
                    </div>

                    {/* Senha */}
                    <div className="space-y-1">
                      <label className="text-[11px] font-bold uppercase tracking-wider text-[#6B6D76]">
                        Senha
                      </label>
                      <div className="relative">
                        <span className="absolute inset-y-0 left-0 flex items-center pl-3.5 text-[#9E9FA8]">
                          <Lock size={15} />
                        </span>
                        <input
                          type={showPassword ? 'text' : 'password'}
                          required
                          value={password}
                          onChange={(e) => setPassword(e.target.value)}
                          placeholder="••••••••"
                          className="w-full pl-10 pr-10 py-2.5 rounded-full border border-[#EFE8DE] bg-[#FAF7F2]/50 text-xs font-medium text-[#18181B] outline-none focus:border-[#18181B] focus:bg-white transition-all placeholder:text-[#9E9FA8]"
                        />
                        <button
                          type="button"
                          onClick={() => setShowPassword(!showPassword)}
                          className="absolute inset-y-0 right-0 flex items-center pr-3.5 text-[#9E9FA8] hover:text-[#18181B]"
                        >
                          {showPassword ? <EyeOff size={15} /> : <Eye size={15} />}
                        </button>
                      </div>
                    </div>

                    {/* Lembrar & Esqueceu Senha */}
                    <div className="flex items-center justify-between text-xs pt-1">
                      <label className="flex items-center space-x-2 cursor-pointer select-none">
                        <input
                          type="checkbox"
                          checked={rememberMe}
                          onChange={(e) => setRememberMe(e.target.checked)}
                          className="rounded border-[#EFE8DE] text-[#18181B] focus:ring-[#18181B] w-3.5 h-3.5"
                        />
                        <span className="text-[#6B6D76] text-xs">Lembrar de mim</span>
                      </label>
                      <button
                        type="button"
                        onClick={() => setView('forgot')}
                        className="text-xs font-semibold text-[#18181B] hover:underline"
                      >
                        Esqueceu a senha?
                      </button>
                    </div>

                    {/* Botão Entrar */}
                    <button
                      type="submit"
                      disabled={isLoading}
                      className="w-full bg-[#18181B] hover:bg-black text-white py-3 rounded-full text-xs font-semibold shadow-sm transition-all active:scale-[0.99] mt-2 flex items-center justify-center cursor-pointer"
                    >
                      {isLoading ? (
                        <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                      ) : (
                        'Acessar Painel'
                      )}
                    </button>
                  </form>

                  {/* Alternar para Cadastro */}
                  <div className="text-center text-xs text-[#6B6D76] pt-2">
                    Ainda não possui acesso?{' '}
                    <button
                      type="button"
                      onClick={() => setView('signup')}
                      className="font-bold text-[#18181B] hover:underline"
                    >
                      Cadastre-se
                    </button>
                  </div>
                </motion.div>
              )}

              {view === 'signup' && (
                <motion.div
                  key="signup"
                  initial={{ opacity: 0, x: 15 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: -15 }}
                  transition={{ duration: 0.2 }}
                  className="space-y-4"
                >
                  <div className="space-y-1">
                    <button
                      type="button"
                      onClick={() => setView('login')}
                      className="flex items-center text-[10px] font-bold uppercase tracking-wider text-[#6B6D76] hover:text-[#18181B] gap-1 transition-colors"
                    >
                      <ArrowLeft size={13} /> Voltar ao Login
                    </button>
                    <h2 className="text-2xl font-bold tracking-tight text-[#18181B] mt-1">
                      Solicitar Acesso
                    </h2>
                    <p className="text-xs text-[#6B6D76]">
                      Preencha seus dados para criar sua conta de operador.
                    </p>
                  </div>

                  <form onSubmit={handleSignUpSubmit} className="space-y-2.5">
                    {/* Nome */}
                    <div className="space-y-0.5">
                      <label className="text-[10px] font-bold uppercase tracking-wider text-[#6B6D76]">
                        Nome Completo
                      </label>
                      <div className="relative">
                        <span className="absolute inset-y-0 left-0 flex items-center pl-3 text-[#9E9FA8]">
                          <User size={14} />
                        </span>
                        <input
                          type="text"
                          required
                          value={signUpName}
                          onChange={(e) => setSignUpName(e.target.value)}
                          placeholder="Seu nome completo"
                          className="w-full pl-9 pr-3 py-2 rounded-full border border-[#EFE8DE] bg-[#FAF7F2]/50 text-xs font-medium text-[#18181B] outline-none focus:border-[#18181B] focus:bg-white transition-all placeholder:text-[#9E9FA8]"
                        />
                      </div>
                    </div>

                    {/* Telefone */}
                    <div className="space-y-0.5">
                      <label className="text-[10px] font-bold uppercase tracking-wider text-[#6B6D76]">
                        Telefone / WhatsApp
                      </label>
                      <div className="relative">
                        <span className="absolute inset-y-0 left-0 flex items-center pl-3 text-[#9E9FA8]">
                          <Phone size={14} />
                        </span>
                        <input
                          type="text"
                          required
                          maxLength={15}
                          value={signUpPhone}
                          onChange={handlePhoneChange}
                          placeholder="(00) 00000-0000"
                          className="w-full pl-9 pr-3 py-2 rounded-full border border-[#EFE8DE] bg-[#FAF7F2]/50 text-xs font-medium text-[#18181B] outline-none focus:border-[#18181B] focus:bg-white transition-all placeholder:text-[#9E9FA8]"
                        />
                      </div>
                    </div>

                    {/* E-mail */}
                    <div className="space-y-0.5">
                      <label className="text-[10px] font-bold uppercase tracking-wider text-[#6B6D76]">
                        E-mail
                      </label>
                      <div className="relative">
                        <span className="absolute inset-y-0 left-0 flex items-center pl-3 text-[#9E9FA8]">
                          <Mail size={14} />
                        </span>
                        <input
                          type="email"
                          required
                          value={signUpEmail}
                          onChange={(e) => setSignUpEmail(e.target.value)}
                          placeholder="exemplo@email.com"
                          className="w-full pl-9 pr-3 py-2 rounded-full border border-[#EFE8DE] bg-[#FAF7F2]/50 text-xs font-medium text-[#18181B] outline-none focus:border-[#18181B] focus:bg-white transition-all placeholder:text-[#9E9FA8]"
                        />
                      </div>
                    </div>

                    {/* Senhas em Grid */}
                    <div className="grid grid-cols-2 gap-2">
                      <div className="space-y-0.5">
                        <label className="text-[10px] font-bold uppercase tracking-wider text-[#6B6D76]">
                          Senha
                        </label>
                        <input
                          type="password"
                          required
                          value={signUpPassword}
                          onChange={(e) => setSignUpPassword(e.target.value)}
                          placeholder="Mínimo 6"
                          className="w-full px-3 py-2 rounded-full border border-[#EFE8DE] bg-[#FAF7F2]/50 text-xs font-medium text-[#18181B] outline-none focus:border-[#18181B] focus:bg-white transition-all"
                        />
                      </div>
                      <div className="space-y-0.5">
                        <label className="text-[10px] font-bold uppercase tracking-wider text-[#6B6D76]">
                          Confirmar
                        </label>
                        <input
                          type="password"
                          required
                          value={signUpConfirmPassword}
                          onChange={(e) => setSignUpConfirmPassword(e.target.value)}
                          placeholder="Repita"
                          className="w-full px-3 py-2 rounded-full border border-[#EFE8DE] bg-[#FAF7F2]/50 text-xs font-medium text-[#18181B] outline-none focus:border-[#18181B] focus:bg-white transition-all"
                        />
                      </div>
                    </div>

                    {/* Termos */}
                    <div className="flex items-center space-x-2 text-xs pt-1">
                      <input
                        id="terms"
                        type="checkbox"
                        checked={acceptTerms}
                        onChange={(e) => setAcceptTerms(e.target.checked)}
                        className="rounded border-[#EFE8DE] text-[#18181B] focus:ring-[#18181B] w-3.5 h-3.5"
                      />
                      <label htmlFor="terms" className="text-[#6B6D76] text-[11px] select-none">
                        Concordo com os termos de uso do sistema.
                      </label>
                    </div>

                    <button
                      type="submit"
                      disabled={isLoading}
                      className="w-full bg-[#18181B] hover:bg-black text-white py-2.5 rounded-full text-xs font-semibold shadow-sm transition-all active:scale-[0.99] mt-2 flex items-center justify-center cursor-pointer"
                    >
                      {isLoading ? (
                        <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                      ) : (
                        'Finalizar Cadastro'
                      )}
                    </button>
                  </form>
                </motion.div>
              )}

              {view === 'forgot' && (
                <motion.div
                  key="forgot"
                  initial={{ opacity: 0, x: 15 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: -15 }}
                  transition={{ duration: 0.2 }}
                  className="space-y-4"
                >
                  <div className="space-y-1">
                    <button
                      type="button"
                      onClick={() => setView('login')}
                      className="flex items-center text-[10px] font-bold uppercase tracking-wider text-[#6B6D76] hover:text-[#18181B] gap-1 transition-colors"
                    >
                      <ArrowLeft size={13} /> Voltar ao Login
                    </button>
                    <h2 className="text-2xl font-bold tracking-tight text-[#18181B] mt-1">
                      Recuperar Senha
                    </h2>
                    <p className="text-xs text-[#6B6D76]">
                      Enviaremos instruções de redefinição para o seu e-mail cadastrado.
                    </p>
                  </div>

                  <form onSubmit={handleForgotSubmit} className="space-y-3.5">
                    <div className="space-y-1">
                      <label className="text-[11px] font-bold uppercase tracking-wider text-[#6B6D76]">
                        E-mail Cadastrado
                      </label>
                      <div className="relative">
                        <span className="absolute inset-y-0 left-0 flex items-center pl-3.5 text-[#9E9FA8]">
                          <Mail size={15} />
                        </span>
                        <input
                          type="email"
                          required
                          value={forgotEmail}
                          onChange={(e) => setForgotEmail(e.target.value)}
                          placeholder="seu.email@exemplo.com"
                          className="w-full pl-10 pr-4 py-2.5 rounded-full border border-[#EFE8DE] bg-[#FAF7F2]/50 text-xs font-medium text-[#18181B] outline-none focus:border-[#18181B] focus:bg-white transition-all placeholder:text-[#9E9FA8]"
                        />
                      </div>
                    </div>

                    <button
                      type="submit"
                      disabled={isLoading}
                      className="w-full bg-[#18181B] hover:bg-black text-white py-3 rounded-full text-xs font-semibold shadow-sm transition-all active:scale-[0.99] mt-2 flex items-center justify-center cursor-pointer"
                    >
                      {isLoading ? (
                        <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                      ) : (
                        'Enviar Link de Recuperação'
                      )}
                    </button>
                  </form>
                </motion.div>
              )}

              {view === 'forgot-success' && (
                <motion.div
                  key="forgot-success"
                  initial={{ opacity: 0, scale: 0.96 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={{ opacity: 0, scale: 0.96 }}
                  transition={{ duration: 0.2 }}
                  className="space-y-4 text-center py-4"
                >
                  <div className="w-14 h-14 bg-pastel-mint text-[#064E3B] rounded-full flex items-center justify-center mx-auto border border-[#9DF5C4]">
                    <CheckCircle2 size={28} />
                  </div>
                  <div className="space-y-1">
                    <h2 className="text-xl font-bold text-[#18181B]">E-mail Enviado!</h2>
                    <p className="text-xs text-[#6B6D76] max-w-xs mx-auto">
                      Verifique sua caixa de entrada em <span className="font-semibold text-[#18181B]">{forgotEmail}</span> para redefinir sua senha.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setView('login');
                      setForgotEmail('');
                    }}
                    className="w-full bg-[#18181B] hover:bg-black text-white py-2.5 rounded-full text-xs font-semibold shadow-sm transition-all mt-2"
                  >
                    Voltar ao Login
                  </button>
                </motion.div>
              )}
            </AnimatePresence>
          </div>

          <div className="text-center text-[10px] text-[#9E9FA8] pt-6">
            © {new Date().getFullYear()} Talyta Piqui. Todos os direitos reservados.
          </div>
        </div>

        {/* COLUNA DIREITA: Imagem Editorial — Wallpaper Talyta Piqui */}
        <div className="hidden md:flex flex-1 bg-[#ECEAE6] border-l border-[#EFE8DE] relative overflow-hidden items-center justify-center min-h-[580px]">
          <img
            src="/import/wallpaper_talyta.png"
            alt="Talyta Piqui Semi Joias - Elegância que revela quem você é"
            className="w-full h-full object-cover object-center select-none pointer-events-none"
          />
        </div>

      </div>

      {/* Modal de Alerta Customizado */}
      <AnimatePresence>
        {modal.isOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setModal({ ...modal, isOpen: false })}
              className="absolute inset-0 bg-neutral-900/30 backdrop-blur-sm"
            />
            <motion.div
              initial={{ opacity: 0, scale: 0.95, y: 10 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 10 }}
              transition={{ type: 'spring', duration: 0.3 }}
              className="relative bg-white w-full max-w-sm rounded-[28px] shadow-[0_20px_50px_rgba(0,0,0,0.1)] p-6 overflow-hidden z-10 border border-[#EFE8DE] flex flex-col items-center text-center space-y-4"
            >
              <button
                type="button"
                onClick={() => setModal({ ...modal, isOpen: false })}
                className="absolute top-4 right-4 text-[#9E9FA8] hover:text-[#18181B]"
              >
                <X size={16} />
              </button>

              <div className="flex items-center justify-center">
                {modal.type === 'success' && (
                  <div className="w-14 h-14 bg-pastel-mint text-[#064E3B] rounded-full flex items-center justify-center border border-[#9DF5C4]">
                    <CheckCircle2 size={30} />
                  </div>
                )}
                {modal.type === 'error' && (
                  <div className="w-14 h-14 bg-pastel-peach text-[#4C0519] rounded-full flex items-center justify-center border border-[#ED9781]">
                    <XCircle size={30} />
                  </div>
                )}
                {modal.type === 'info' && (
                  <div className="w-14 h-14 bg-pastel-blue text-[#082F49] rounded-full flex items-center justify-center border border-[#9DC0F5]">
                    <AlertCircle size={30} />
                  </div>
                )}
              </div>

              <div className="space-y-1">
                <h3 className="text-base font-bold text-[#18181B]">{modal.title}</h3>
                <p className="text-xs text-[#6B6D76] leading-relaxed">{modal.message}</p>
              </div>

              <button
                type="button"
                onClick={() => {
                  const onConfirm = modal.onConfirm;
                  setModal({ ...modal, isOpen: false });
                  if (onConfirm) onConfirm();
                }}
                className="w-full py-2.5 rounded-full font-semibold text-xs text-white bg-[#18181B] hover:bg-black shadow-sm transition-all active:scale-[0.99] cursor-pointer"
              >
                Entendido
              </button>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

    </div>
  );
};

export default LoginPage;
