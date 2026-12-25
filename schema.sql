-- =============================================================================
-- Tabela única de salvamento para jogos.travessiaeducacao.com.br (Cloudflare D1)
--
-- Autenticação:
--   A validação de usuários reutiliza diretamente as tabelas do banco D1 do
--   Portal Travessia (`travessia-portal-db`): users, password_credentials,
--   student_accounts, children, families, family_memberships, user_roles e
--   auth_sessions. Nenhuma tabela `users` é criada aqui.
--
-- Implantação:
--   - Opção A (recomendada): execute este SQL no console do D1 `travessia-portal-db`
--     e configure um único binding `DB` no projeto Cloudflare Pages.
--   - Opção B (bancos separados): execute este SQL em um banco `travessia-jogos-db`
--     ligado ao binding `DB` e ligue `travessia-portal-db` ao binding `AUTH_DB`.
-- =============================================================================

CREATE TABLE IF NOT EXISTS game_saves (
  id          INTEGER PRIMARY KEY AUTOINCREMENT,
  game_slug   TEXT NOT NULL,               -- Ex.: 'gridzero', 'xadrez', etc.
  user_id     TEXT,                        -- users.id autenticado no Portal Travessia
  save_code   TEXT,                        -- Código opcional de sincronização (ex.: 'GZ-7K4M2P')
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
