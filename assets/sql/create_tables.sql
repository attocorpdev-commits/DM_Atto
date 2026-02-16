-- ========== SCRIPT DE CRIAÇÃO DE TABELAS - ATTO DM IA ==========
-- Execute este script no SQL Editor do Supabase
-- https://app.supabase.com/project/fcoeomxfqukknlguktge/editor

-- ========== 1. TABELA DE USUÁRIOS ==========
CREATE TABLE IF NOT EXISTS usuarios (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  email TEXT UNIQUE NOT NULL,
  senha_hash TEXT,
  plano TEXT DEFAULT 'gratuito',
  prompt_ia TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Índice para busca rápida por email
CREATE INDEX IF NOT EXISTS idx_usuarios_email ON usuarios(email);

-- ========== 2. TABELA DE PALAVRAS-CHAVE ==========
CREATE TABLE IF NOT EXISTS palavras_chave (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID REFERENCES usuarios(id) ON DELETE CASCADE NOT NULL,
  palavra TEXT NOT NULL,
  mensagem TEXT NOT NULL,
  comentario TEXT,
  status TEXT DEFAULT 'active' CHECK (status IN ('active', 'inactive')),
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Índice para busca por usuário
CREATE INDEX IF NOT EXISTS idx_palavras_chave_user ON palavras_chave(user_id);

-- ========== 3. TABELA DE COLUNAS KANBAN ==========
CREATE TABLE IF NOT EXISTS colunas_kanban (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID REFERENCES usuarios(id) ON DELETE CASCADE NOT NULL,
  nome TEXT NOT NULL,
  cor TEXT DEFAULT '#667eea',
  ordem INTEGER NOT NULL,
  status TEXT DEFAULT 'active' CHECK (status IN ('active', 'inactive')),
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Índice para busca e ordenação
CREATE INDEX IF NOT EXISTS idx_colunas_user_ordem ON colunas_kanban(user_id, ordem);

-- ========== 4. TABELA DE TAGS ==========
CREATE TABLE IF NOT EXISTS tags (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID REFERENCES usuarios(id) ON DELETE CASCADE NOT NULL,
  tag TEXT NOT NULL,
  cor TEXT DEFAULT '#667eea',
  status TEXT DEFAULT 'active' CHECK (status IN ('active', 'inactive')),
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Índice para busca por usuário
CREATE INDEX IF NOT EXISTS idx_tags_user ON tags(user_id);

-- ========== 5. TABELA DE LEADS ==========
CREATE TABLE IF NOT EXISTS leads (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID REFERENCES usuarios(id) ON DELETE CASCADE NOT NULL,
  coluna_id UUID REFERENCES colunas_kanban(id) ON DELETE SET NULL,
  tag_id UUID REFERENCES tags(id) ON DELETE SET NULL,
  nome TEXT NOT NULL,
  instagram TEXT NOT NULL,
  id_instagram TEXT,
  foto TEXT,
  seguidor BOOLEAN DEFAULT false,
  qtd_seguidores INTEGER DEFAULT 0,
  whatsapp TEXT,
  valor DECIMAL(10,2) DEFAULT 0,
  automacao BOOLEAN DEFAULT true,
  observacao TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Índices para performance
CREATE INDEX IF NOT EXISTS idx_leads_user ON leads(user_id);
CREATE INDEX IF NOT EXISTS idx_leads_coluna ON leads(coluna_id);
CREATE INDEX IF NOT EXISTS idx_leads_created_at ON leads(created_at);

-- ========== ROW LEVEL SECURITY (RLS) ==========

-- Ativar RLS em todas as tabelas
ALTER TABLE usuarios ENABLE ROW LEVEL SECURITY;
ALTER TABLE palavras_chave ENABLE ROW LEVEL SECURITY;
ALTER TABLE colunas_kanban ENABLE ROW LEVEL SECURITY;
ALTER TABLE tags ENABLE ROW LEVEL SECURITY;
ALTER TABLE leads ENABLE ROW LEVEL SECURITY;

-- ========== POLÍTICAS DE SEGURANÇA ==========

-- Usuários: cada usuário vê apenas seu próprio registro
CREATE POLICY "Users can view own data" ON usuarios
  FOR SELECT USING (auth.uid() = id);

CREATE POLICY "Users can update own data" ON usuarios
  FOR UPDATE USING (auth.uid() = id);

-- Palavras-chave: acesso completo apenas aos próprios dados
CREATE POLICY "Users can view own keywords" ON palavras_chave
  FOR SELECT USING (auth.uid() = user_id);

CREATE POLICY "Users can insert own keywords" ON palavras_chave
  FOR INSERT WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update own keywords" ON palavras_chave
  FOR UPDATE USING (auth.uid() = user_id);

CREATE POLICY "Users can delete own keywords" ON palavras_chave
  FOR DELETE USING (auth.uid() = user_id);

-- Colunas Kanban: acesso completo apenas aos próprios dados
CREATE POLICY "Users can view own columns" ON colunas_kanban
  FOR SELECT USING (auth.uid() = user_id);

CREATE POLICY "Users can insert own columns" ON colunas_kanban
  FOR INSERT WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update own columns" ON colunas_kanban
  FOR UPDATE USING (auth.uid() = user_id);

CREATE POLICY "Users can delete own columns" ON colunas_kanban
  FOR DELETE USING (auth.uid() = user_id);

-- Tags: acesso completo apenas aos próprios dados
CREATE POLICY "Users can view own tags" ON tags
  FOR SELECT USING (auth.uid() = user_id);

CREATE POLICY "Users can insert own tags" ON tags
  FOR INSERT WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update own tags" ON tags
  FOR UPDATE USING (auth.uid() = user_id);

CREATE POLICY "Users can delete own tags" ON tags
  FOR DELETE USING (auth.uid() = user_id);

-- Leads: acesso completo apenas aos próprios dados
CREATE POLICY "Users can view own leads" ON leads
  FOR SELECT USING (auth.uid() = user_id);

CREATE POLICY "Users can insert own leads" ON leads
  FOR INSERT WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update own leads" ON leads
  FOR UPDATE USING (auth.uid() = user_id);

CREATE POLICY "Users can delete own leads" ON leads
  FOR DELETE USING (auth.uid() = user_id);

-- ========== TRIGGERS PARA UPDATED_AT ==========

-- Função para atualizar o campo updated_at automaticamente
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Aplicar trigger em todas as tabelas
CREATE TRIGGER update_usuarios_updated_at BEFORE UPDATE ON usuarios
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_palavras_chave_updated_at BEFORE UPDATE ON palavras_chave
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_colunas_kanban_updated_at BEFORE UPDATE ON colunas_kanban
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_tags_updated_at BEFORE UPDATE ON tags
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_leads_updated_at BEFORE UPDATE ON leads
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- ========== FIM DO SCRIPT ==========
-- ✅ Todas as tabelas, índices, políticas RLS e triggers foram criados!
