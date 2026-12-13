const db = require('./db');

const obter = (tipo) => db.prepare('SELECT * FROM paineis WHERE tipo = ?').get(tipo);
const salvar = (tipo, canalId, mensagemId) =>
  db.prepare(`INSERT INTO paineis (tipo, canal_id, mensagem_id) VALUES (?, ?, ?)
              ON CONFLICT (tipo) DO UPDATE SET canal_id = excluded.canal_id, mensagem_id = excluded.mensagem_id`)
    .run(tipo, canalId, mensagemId);
const remover = (tipo) => db.prepare('DELETE FROM paineis WHERE tipo = ?').run(tipo);

module.exports = { obter, salvar, remover };
