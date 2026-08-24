-- Migration: Remove Bubble.io integration columns
-- Description: Drops bubble_id column and associated unique constraints from all public tables.

ALTER TABLE public.clientes DROP COLUMN IF EXISTS bubble_id;
ALTER TABLE public.grupos DROP COLUMN IF EXISTS bubble_id;
ALTER TABLE public.consorcios DROP COLUMN IF EXISTS bubble_id;
ALTER TABLE public.consorcios_pagamentos DROP COLUMN IF EXISTS bubble_id;
ALTER TABLE public.historico DROP COLUMN IF EXISTS bubble_id;
ALTER TABLE public.crediarios DROP COLUMN IF EXISTS bubble_id;
