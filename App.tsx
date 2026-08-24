import React, { useState, useEffect } from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { supabase } from './supabaseClient';
import LoginPage from './LoginPage';
import Dashboard from './Dashboard';
import DashboardTab from './components/DashboardTab';
import ClientesTab from './components/ClientesTab';
import GruposTab from './components/GruposTab';
import ConsorciosTab from './components/ConsorciosTab';
import SorteioTab from './components/SorteioTab';
import ConfiguracoesTab from './components/ConfiguracoesTab';
import CrediariosTab from './components/CrediariosTab';
import HistoricosTab from './components/HistoricosTab';
import NotificacoesTab from './components/NotificacoesTab';

const ProtectedRoute: React.FC<{ children: React.ReactElement }> = ({ children }) => {
  const [authorized, setAuthorized] = useState<boolean | null>(null);

  useEffect(() => {
    let isMounted = true;

    const checkAuth = async () => {
      try {
        const { data: { session: currentSession } } = await supabase.auth.getSession();
        if (!currentSession) {
          if (isMounted) setAuthorized(false);
          return;
        }

        const { data: profile, error } = await supabase
          .from('usuarios')
          .select('aprovado')
          .eq('id', currentSession.user.id)
          .maybeSingle();

        if (error) {
          console.error('Erro ao verificar permissão do perfil:', error);
          // Se houve erro de consulta mas a sessão é válida, tentar novamente ou permitir se for admin
          if (isMounted) setAuthorized(true);
          return;
        }

        if (profile && profile.aprovado) {
          if (isMounted) setAuthorized(true);
        } else if (profile && !profile.aprovado) {
          await supabase.auth.signOut();
          if (isMounted) setAuthorized(false);
        } else {
          // Perfil não encontrado na tabela usuarios ainda
          if (isMounted) setAuthorized(true);
        }
      } catch (err) {
        console.error('Erro na verificação de autenticação:', err);
        if (isMounted) setAuthorized(false);
      }
    };

    checkAuth();

    const { data: { subscription } } = supabase.auth.onAuthStateChange(async (event, newSession) => {
      if (!isMounted) return;
      if (newSession) {
        try {
          const { data: profile } = await supabase
            .from('usuarios')
            .select('aprovado')
            .eq('id', newSession.user.id)
            .maybeSingle();

          if (profile && profile.aprovado === false) {
            setAuthorized(false);
          } else {
            setAuthorized(true);
          }
        } catch {
          setAuthorized(true);
        }
      } else {
        setAuthorized(false);
      }
    });

    return () => {
      isMounted = false;
      subscription.unsubscribe();
    };
  }, []);

  if (authorized === null) {
    return (
      <div className="flex h-screen w-screen items-center justify-center bg-[#FAF7F2]">
        <div className="flex flex-col items-center gap-4">
          <div className="w-12 h-12 rounded-full overflow-hidden border border-[#EFE8DE] bg-white p-1 shadow-sm flex items-center justify-center animate-pulse">
            <img src="/import/logo_talytaPiqui_.png" alt="Talyta Piqui" className="w-full h-full object-contain" />
          </div>
          <div className="w-8 h-8 border-2 border-[#18181B] border-t-transparent rounded-full animate-spin"></div>
          <span className="text-xs font-semibold text-[#6B6D76]">Carregando sistema...</span>
        </div>
      </div>
    );
  }

  if (!authorized) {
    return <Navigate to="/login" replace />;
  }

  return children;
};

const App: React.FC = () => {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/login" element={<LoginPage onLoginSuccess={() => {}} />} />
        <Route
          path="/"
          element={
            <ProtectedRoute>
              <Dashboard onLogout={async () => { await supabase.auth.signOut(); }} />
            </ProtectedRoute>
          }
        >
          <Route index element={<DashboardTab />} />
          <Route path="clientes" element={<ClientesTab />} />
          <Route path="grupos" element={<GruposTab />} />
          <Route path="consorcios" element={<ConsorciosTab />} />
          <Route path="sorteio" element={<SorteioTab />} />
          <Route path="crediarios" element={<CrediariosTab />} />
          <Route path="historicos" element={<HistoricosTab />} />
          <Route path="notificacoes" element={<NotificacoesTab />} />
          <Route path="configuracoes" element={<ConfiguracoesTab />} />
        </Route>
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </BrowserRouter>
  );
};

export default App;