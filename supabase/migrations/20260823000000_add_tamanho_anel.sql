-- Migration: add_tamanho_anel_to_clientes
-- Adiciona o campo tamanho_anel na tabela clientes

ALTER TABLE public.clientes ADD COLUMN tamanho_anel VARCHAR(50) DEFAULT NULL;
