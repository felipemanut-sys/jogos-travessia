-- =============================================================================
-- Tabela única de salvamento para jogos.travessiaeducacao.com.br (Cloudflare D1)
-- Suporta salvamento imediato por código (save_code) e transição automática
-- para contas do Portal Travessia (user_id) sem precisar recriar o banco.
-- =============================================================================

CREATE TABLE IF NOT EXISTS game_saves (
  id          INTEGER PRIMARY KEY AUTOINCREMENT,
  game_slug   TEXT NOT NULL,               -- Ex.: 'gridzero', 'xadrez', etc.
  user_id     TEXT,                        -- Preenchido quando o login do portal estiver ativo
  save_code   TEXT,                        -- Código de sincronização (ex.: 'GZ-7K4M2P')
  data_json   TEXT NOT NULL,               -- Estado completo salvo pelo jogo em JSON
  updated_at  INTEGER NOT NULL             -- Timestamp (ms) para manter o save mais recente
);

-- Índices únicos para buscas rápidas e upsert seguro
CREATE UNIQUE INDEX IF NOT EXISTS idx_game_saves_slug_code
  ON game_saves (game_slug, save_code)
  WHERE save_code IS NOT NULL;

CREATE UNIQUE INDEX IF NOT EXISTS idx_game_saves_slug_user
  ON game_saves (game_slug, user_id)
  WHERE user_id IS NOT NULL;

CREATE INDEX IF NOT EXISTS idx_game_saves_updated
  ON game_saves (game_slug, updated_at DESC);

-- =============================================================================
-- Tabela de usuários (OPCIONAL — use apenas se o subdomínio de jogos não for
-- consultar diretamente o endpoint ou o banco D1 da Biblioteca/Portal).
-- =============================================================================
CREATE TABLE IF NOT EXISTS users (
  id            INTEGER PRIMARY KEY AUTOINCREMENT,
  name          TEXT NOT NULL,
  email         TEXT NOT NULL UNIQUE,
  username      TEXT UNIQUE,
  password_hash TEXT NOT NULL,             -- Formato recomendado: pbkdf2$<iter>$<saltHex>$<hashHex>
  role          TEXT NOT NULL DEFAULT 'student',
  active        INTEGER NOT NULL DEFAULT 1,
  created_at    INTEGER NOT NULL
);
