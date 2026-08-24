-- Migration: Initial Schema for Mundo Fitness / Talyta Piqui
-- Description: Creates the base tables clientes, grupos, consorcios with indexes, triggers and RLS policies.

-- 1. Enable required extensions
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";
CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- 2. Utility Functions
CREATE OR REPLACE FUNCTION public.update_modified_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = now();
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- 3. Base Tables

-- Table: public.clientes
CREATE TABLE IF NOT EXISTS public.clientes (
    id uuid NOT NULL DEFAULT gen_random_uuid(),
    nome character varying NOT NULL,
    celular character varying NULL,
    email character varying NULL,
    endereco text NULL,
    datanascimento timestamp with time zone NULL,
    outrasinformacoes text NULL,
    vestetamanho character varying NULL,
    plano character varying DEFAULT 'Básico'::character varying,
    status character varying DEFAULT 'Ativo'::character varying,
    created_at timestamp with time zone NOT NULL DEFAULT now(),
    updated_at timestamp with time zone NOT NULL DEFAULT now(),
    data_cadastro timestamp with time zone DEFAULT timezone('utc'::text, now()),
    CONSTRAINT clientes_pkey PRIMARY KEY (id)
);

-- Table: public.grupos
CREATE TABLE IF NOT EXISTS public.grupos (
    id uuid NOT NULL DEFAULT gen_random_uuid(),
    periodo_text character varying NULL,
    valor_number numeric NULL,
    valorcota_number numeric NULL,
    mesinicial_date timestamp with time zone NULL,
    mesfinal_date timestamp with time zone NULL,
    encerrado_boolean boolean NOT NULL DEFAULT false,
    created_at timestamp with time zone NOT NULL DEFAULT now(),
    updated_at timestamp with time zone NOT NULL DEFAULT now(),
    CONSTRAINT grupos_pkey PRIMARY KEY (id)
);

-- Table: public.consorcios
CREATE TABLE IF NOT EXISTS public.consorcios (
    id uuid NOT NULL DEFAULT gen_random_uuid(),
    cliente_id uuid NULL,
    grupo_id uuid NULL,
    dataretirada_date timestamp with time zone NULL,
    vencimentodia_number integer NULL,
    cotano_number integer NULL,
    mesretirada_text text NULL,
    valor_retirado_number numeric NULL,
    credito_haver_number numeric NULL,
    created_at timestamp with time zone NOT NULL DEFAULT now(),
    updated_at timestamp with time zone NOT NULL DEFAULT now(),
    CONSTRAINT consorcios_pkey PRIMARY KEY (id),
    CONSTRAINT consorcios_cliente_id_fkey FOREIGN KEY (cliente_id) REFERENCES public.clientes(id) ON DELETE CASCADE,
    CONSTRAINT consorcios_grupo_id_fkey FOREIGN KEY (grupo_id) REFERENCES public.grupos(id) ON DELETE SET NULL
);

-- Triggers for base tables
DROP TRIGGER IF EXISTS update_clientes_changetimestamp ON public.clientes;
CREATE TRIGGER update_clientes_changetimestamp
    BEFORE UPDATE ON public.clientes
    FOR EACH ROW EXECUTE FUNCTION public.update_modified_column();

DROP TRIGGER IF EXISTS update_grupos_changetimestamp ON public.grupos;
CREATE TRIGGER update_grupos_changetimestamp
    BEFORE UPDATE ON public.grupos
    FOR EACH ROW EXECUTE FUNCTION public.update_modified_column();

DROP TRIGGER IF EXISTS update_consorcios_changetimestamp ON public.consorcios;
CREATE TRIGGER update_consorcios_changetimestamp
    BEFORE UPDATE ON public.consorcios
    FOR EACH ROW EXECUTE FUNCTION public.update_modified_column();

-- Enable RLS
ALTER TABLE public.clientes ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.grupos ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.consorcios ENABLE ROW LEVEL SECURITY;

-- Policies
CREATE POLICY "Permitir acesso público geral" ON public.clientes
    FOR ALL TO public USING (true) WITH CHECK (true);

CREATE POLICY "Permitir acesso público geral" ON public.grupos
    FOR ALL TO public USING (true) WITH CHECK (true);

CREATE POLICY "Permitir acesso público geral para consorcios" ON public.consorcios
    FOR ALL TO public USING (true) WITH CHECK (true);

-- Grants
GRANT ALL ON TABLE public.clientes TO anon, authenticated, service_role;
GRANT ALL ON TABLE public.grupos TO anon, authenticated, service_role;
GRANT ALL ON TABLE public.consorcios TO anon, authenticated, service_role;
