const db = require('./db');

const obter = (userId) => db.prepare('SELECT canal_id FROM canais_farm WHERE user_id = ?').get(userId)?.canal_id;
const salvar = (userId, canalId) =>
  db.prepare(`INSERT INTO canais_farm (user_id, canal_id) VALUES (?, ?)
              ON CONFLICT (user_id) DO UPDATE SET canal_id = excluded.canal_id`).run(userId, canalId);
const todos = () => db.prepare('SELECT user_id, canal_id FROM canais_farm').all();
const removerPorCanal = (canalId) => db.prepare('DELETE FROM canais_farm WHERE canal_id = ?').run(canalId);
const membro = (userId) => db.prepare('SELECT nome, passaporte FROM membros WHERE user_id = ?').get(userId);

module.exports = { obter, salvar, todos, removerPorCanal, membro };
