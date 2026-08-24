-- ============================================================
-- Migration: Triggers para conversão automática de campos
-- de texto para MAIÚSCULO (UPPER CASE)
-- Criado em: 2026-08-23
-- ============================================================

-- ============================================================
-- 1. FUNÇÕES DE TRIGGER
-- ============================================================

-- ---- CLIENTES ----
CREATE OR REPLACE FUNCTION fn_uppercase_clientes()
RETURNS TRIGGER AS $$
BEGIN
  NEW.nome := UPPER(NEW.nome);
  NEW.endereco := UPPER(NEW.endereco);
  NEW.outrasinformacoes := UPPER(NEW.outrasinformacoes);
  NEW.vestetamanho := UPPER(NEW.vestetamanho);
  NEW.plano := UPPER(NEW.plano);
  NEW.status := UPPER(NEW.status);
  NEW.preferencia_produto := UPPER(NEW.preferencia_produto);
  NEW.tamanho_anel := UPPER(NEW.tamanho_anel);
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- ---- USUARIOS ----
CREATE OR REPLACE FUNCTION fn_uppercase_usuarios()
RETURNS TRIGGER AS $$
BEGIN
  NEW.nome := UPPER(NEW.nome);
  NEW.regra := UPPER(NEW.regra);
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- ---- GRUPOS ----
CREATE OR REPLACE FUNCTION fn_uppercase_grupos()
RETURNS TRIGGER AS $$
BEGIN
  NEW.periodo_text := UPPER(NEW.periodo_text);
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- ---- CONSORCIOS ----
CREATE OR REPLACE FUNCTION fn_uppercase_consorcios()
RETURNS TRIGGER AS $$
BEGIN
  NEW.mesretirada_text := UPPER(NEW.mesretirada_text);
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- ---- CONSORCIOS_PAGAMENTOS ----
CREATE OR REPLACE FUNCTION fn_uppercase_consorcios_pagamentos()
RETURNS TRIGGER AS $$
BEGIN
  NEW.mesano_text := UPPER(NEW.mesano_text);
  NEW.grupo_text := UPPER(NEW.grupo_text);
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- ---- CREDIARIOS ----
CREATE OR REPLACE FUNCTION fn_uppercase_crediarios()
RETURNS TRIGGER AS $$
BEGIN
  NEW.forma_pagamento := UPPER(NEW.forma_pagamento);
  NEW.parcelas := UPPER(NEW.parcelas);
  NEW.tipo_pagamento := UPPER(NEW.tipo_pagamento);
  NEW.referente_a := UPPER(NEW.referente_a);
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- ---- HISTORICO ----
CREATE OR REPLACE FUNCTION fn_uppercase_historico()
RETURNS TRIGGER AS $$
BEGIN
  NEW.descricao := UPPER(NEW.descricao);
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;


-- ============================================================
-- 2. TRIGGERS (BEFORE INSERT OR UPDATE)
-- ============================================================

CREATE TRIGGER trg_uppercase_clientes
  BEFORE INSERT OR UPDATE ON clientes
  FOR EACH ROW
  EXECUTE FUNCTION fn_uppercase_clientes();

CREATE TRIGGER trg_uppercase_usuarios
  BEFORE INSERT OR UPDATE ON usuarios
  FOR EACH ROW
  EXECUTE FUNCTION fn_uppercase_usuarios();

CREATE TRIGGER trg_uppercase_grupos
  BEFORE INSERT OR UPDATE ON grupos
  FOR EACH ROW
  EXECUTE FUNCTION fn_uppercase_grupos();

CREATE TRIGGER trg_uppercase_consorcios
  BEFORE INSERT OR UPDATE ON consorcios
  FOR EACH ROW
  EXECUTE FUNCTION fn_uppercase_consorcios();

CREATE TRIGGER trg_uppercase_consorcios_pagamentos
  BEFORE INSERT OR UPDATE ON consorcios_pagamentos
  FOR EACH ROW
  EXECUTE FUNCTION fn_uppercase_consorcios_pagamentos();

CREATE TRIGGER trg_uppercase_crediarios
  BEFORE INSERT OR UPDATE ON crediarios
  FOR EACH ROW
  EXECUTE FUNCTION fn_uppercase_crediarios();

CREATE TRIGGER trg_uppercase_historico
  BEFORE INSERT OR UPDATE ON historico
  FOR EACH ROW
  EXECUTE FUNCTION fn_uppercase_historico();


-- ============================================================
-- 3. NORMALIZAÇÃO DOS DADOS EXISTENTES
-- Os triggers BEFORE UPDATE serão acionados automaticamente,
-- mas fazemos o UPDATE explícito para garantir a conversão.
-- ============================================================

UPDATE clientes SET
  nome = UPPER(nome),
  endereco = UPPER(endereco),
  outrasinformacoes = UPPER(outrasinformacoes),
  vestetamanho = UPPER(vestetamanho),
  plano = UPPER(plano),
  status = UPPER(status),
  preferencia_produto = UPPER(preferencia_produto),
  tamanho_anel = UPPER(tamanho_anel)
WHERE id IS NOT NULL;

UPDATE usuarios SET
  nome = UPPER(nome),
  regra = UPPER(regra)
WHERE id IS NOT NULL;

UPDATE grupos SET
  periodo_text = UPPER(periodo_text)
WHERE id IS NOT NULL;

UPDATE consorcios SET
  mesretirada_text = UPPER(mesretirada_text)
WHERE id IS NOT NULL;

UPDATE consorcios_pagamentos SET
  mesano_text = UPPER(mesano_text),
  grupo_text = UPPER(grupo_text)
WHERE id IS NOT NULL;

UPDATE crediarios SET
  forma_pagamento = UPPER(forma_pagamento),
  parcelas = UPPER(parcelas),
  tipo_pagamento = UPPER(tipo_pagamento),
  referente_a = UPPER(referente_a)
WHERE id IS NOT NULL;

UPDATE historico SET
  descricao = UPPER(descricao)
WHERE id IS NOT NULL;
