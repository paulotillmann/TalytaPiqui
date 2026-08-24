# Talyta Piqui - Gestão de Semijoias & Consórcios

Sistema de gestão financeira, consórcios, crediários e clientes desenvolvido com **React 19**, **TypeScript**, **Tailwind CSS** e **Supabase**.

---

## 🚀 Tecnologias

- **Frontend:** React 19, TypeScript, Vite, Tailwind CSS, Framer Motion, Lucide Icons, React Router v7
- **Backend & Banco de Dados:** Supabase (PostgreSQL, Supabase Auth, Row Level Security, Triggers & Functions)
- **Hospedagem / Deploy:** Cloudflare Pages

---

## 💻 Como Rodar Localmente

1. **Clone o repositório:**
   ```bash
   git clone https://github.com/paulotillmann/TalytaPiqui.git
   cd TalytaPiqui
   ```

2. **Instale as dependências:**
   ```bash
   npm install
   ```

3. **Configure o `.env`:**
   Copie `.env.example` para `.env` e defina as credenciais do Supabase:
   ```env
   VITE_SUPABASE_URL=https://rygmcwxqvkqpnagzkpse.supabase.co
   VITE_SUPABASE_ANON_KEY=sua_chave_anon_aqui
   ```

4. **Inicie o servidor de desenvolvimento:**
   ```bash
   npm run dev
   ```

5. **Gere a build de produção:**
   ```bash
   npm run build
   ```

---

## ☁️ Publicação no Cloudflare Pages

### Opção 1: Deploy Automático via Git (Recomendado)

1. Acesse o [Painel da Cloudflare](https://dash.cloudflare.com/) > **Workers & Pages** > **Create application** > **Pages** > **Connect to Git**.
2. Selecione o repositório `paulotillmann/TalytaPiqui`.
3. Configure os parâmetros de build:
   - **Framework preset:** `Vite`
   - **Build command:** `npm run build`
   - **Build output directory:** `dist`
4. Em **Environment variables**, adicione:
   - `VITE_SUPABASE_URL`: `https://rygmcwxqvkqpnagzkpse.supabase.co`
   - `VITE_SUPABASE_ANON_KEY`: sua chave pública anon do Supabase
5. Clique em **Save and Deploy**. O arquivo `public/_redirects` já está configurado para suportar o roteamento SPA do React Router.

### Opção 2: Deploy Direto via Wrangler CLI

1. Faça login no Wrangler:
   ```bash
   npx wrangler login
   ```
2. Execute o script de publicação:
   ```bash
   npm run deploy
   ```
