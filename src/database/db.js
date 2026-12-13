// Conexão SQLite e criação do schema.
const fs = require('node:fs');
const path = require('node:path');
const Database = require('better-sqlite3');

const pasta = path.join(__dirname, '..', '..', 'data');
fs.mkdirSync(pasta, { recursive: true });

const db = new Database(path.join(pasta, 'bot.db'));
db.pragma('journal_mode = WAL');
db.pragma('foreign_keys = ON');

db.exec(`
  CREATE TABLE IF NOT EXISTS membros (
    user_id      TEXT PRIMARY KEY,
    passaporte   TEXT NOT NULL,
    nome         TEXT NOT NULL,
    telefone     TEXT NOT NULL,
    recrutador   TEXT NOT NULL,
    aprovado_por TEXT NOT NULL,
    criado_em    INTEGER NOT NULL DEFAULT (unixepoch())
  );

  CREATE TABLE IF NOT EXISTS setagens (
    id         INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id    TEXT NOT NULL,
    passaporte TEXT NOT NULL,
    nome       TEXT NOT NULL,
    telefone   TEXT NOT NULL,
    recrutador TEXT NOT NULL,
    status     TEXT NOT NULL DEFAULT 'pendente'
  );
  CREATE UNIQUE INDEX IF NOT EXISTS setagem_aberta
    ON setagens (user_id) WHERE status IN ('pendente', 'processando');

  -- resetado_em preserva o histórico após o /resetar-farm
  CREATE TABLE IF NOT EXISTS farm (
    id          INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id     TEXT NOT NULL,
    tipo        TEXT NOT NULL CHECK (tipo IN ('farm', 'venda')),
    item        TEXT NOT NULL,
    quantidade  INTEGER NOT NULL CHECK (quantidade > 0),
    observacao  TEXT,
    criado_em   INTEGER NOT NULL DEFAULT (unixepoch()),
    resetado_em INTEGER
  );

  CREATE TABLE IF NOT EXISTS tickets (
    id        INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id   TEXT NOT NULL,
    categoria TEXT NOT NULL,
    canal_id  TEXT,
    status    TEXT NOT NULL DEFAULT 'aberto',
    criado_em INTEGER NOT NULL DEFAULT (unixepoch())
  );
  CREATE UNIQUE INDEX IF NOT EXISTS ticket_aberto
    ON tickets (user_id, categoria) WHERE status <> 'fechado';

  -- tipo: 'acao' (calendário) ou 'lista' (/escalacao-agora)
  CREATE TABLE IF NOT EXISTS eventos (
    id         INTEGER PRIMARY KEY AUTOINCREMENT,
    tipo       TEXT NOT NULL CHECK (tipo IN ('acao', 'lista')),
    nome       TEXT NOT NULL,
    data       TEXT,
    horario    TEXT NOT NULL,
    vagas      INTEGER NOT NULL,
    observacao TEXT,
    criador_id TEXT NOT NULL,
    canal_id   TEXT,
    mensagem_id TEXT,
    status     TEXT NOT NULL DEFAULT 'aberto'
  );

  -- A ordem do id define titulares (primeiros N) e reserva.
  CREATE TABLE IF NOT EXISTS inscritos (
    id        INTEGER PRIMARY KEY AUTOINCREMENT,
    evento_id INTEGER NOT NULL REFERENCES eventos(id) ON DELETE CASCADE,
    user_id   TEXT NOT NULL,
    UNIQUE (evento_id, user_id)
  );

  CREATE TABLE IF NOT EXISTS permissoes (
    acao     TEXT NOT NULL,
    cargo_id TEXT NOT NULL,
    modo     TEXT NOT NULL CHECK (modo IN ('permitir', 'bloquear')),
    PRIMARY KEY (acao, cargo_id)
  );

  CREATE TABLE IF NOT EXISTS canais_farm (
    user_id  TEXT PRIMARY KEY,
    canal_id TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS advertencias (
    id           INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id      TEXT NOT NULL,
    motivo       TEXT NOT NULL,
    autor_id     TEXT NOT NULL,
    criado_em    INTEGER NOT NULL DEFAULT (unixepoch()),
    expira_em    INTEGER,
    removida_por TEXT
  );

  CREATE TABLE IF NOT EXISTS paineis (
    tipo        TEXT PRIMARY KEY,
    canal_id    TEXT NOT NULL,
    mensagem_id TEXT NOT NULL
  );
`);

// Colunas de venda (quantidade guarda o valor em R$; unidades, o que foi vendido).
const colunas = db.prepare('PRAGMA table_info(farm)').all().map((c) => c.name);
for (const [nome, tipo] of [['unidades', 'INTEGER'], ['comissao', 'INTEGER'], ['comprador', 'TEXT'], ['parceria', 'INTEGER']]) {
  if (!colunas.includes(nome)) db.exec(`ALTER TABLE farm ADD COLUMN ${nome} ${tipo}`);
}

module.exports = db;
