-- Adicionar campo preferencia_produto na tabela clientes
ALTER TABLE public.clientes ADD COLUMN IF NOT EXISTS preferencia_produto TEXT;

-- Comentário explicativo na coluna
COMMENT ON COLUMN public.clientes.preferencia_produto IS 'Preferência de produtos da cliente (ex: brincos, colares, anéis, ouro, prata)';
