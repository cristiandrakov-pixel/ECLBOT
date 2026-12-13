const db = require('./db');

/** Reserva o ticket antes de criar o canal; null se já houver um aberto na categoria. */
function reservar(userId, categoria) {
  const r = db.prepare('INSERT OR IGNORE INTO tickets (user_id, categoria) VALUES (?, ?)').run(userId, categoria);
  return r.changes ? Number(r.lastInsertRowid) : null;
}

const aberto = (userId, categoria) =>
  db.prepare("SELECT * FROM tickets WHERE user_id = ? AND categoria = ? AND status <> 'fechado'").get(userId, categoria);
const porCanal = (canalId) => db.prepare('SELECT * FROM tickets WHERE canal_id = ?').get(canalId);
const definirCanal = (id, canalId) => db.prepare('UPDATE tickets SET canal_id = ? WHERE id = ?').run(canalId, id);
const definirStatus = (id, status) => db.prepare('UPDATE tickets SET status = ? WHERE id = ?').run(status, id);
const remover = (id) => db.prepare('DELETE FROM tickets WHERE id = ?').run(id);
const fecharPorCanal = (canalId) => db.prepare("UPDATE tickets SET status = 'fechado' WHERE canal_id = ?").run(canalId);
const reivindicarFechamento = (id) =>
  db.prepare("UPDATE tickets SET status = 'fechando' WHERE id = ? AND status = 'aberto'").run(id).changes === 1;

const abertos = () => db.prepare("SELECT * FROM tickets WHERE status = 'aberto' AND canal_id IS NOT NULL").all();

function destravar() {
  db.prepare("UPDATE tickets SET status = 'aberto' WHERE status = 'fechando'").run();
  db.prepare("DELETE FROM tickets WHERE canal_id IS NULL").run();
}

module.exports = {
  reservar, aberto, porCanal, definirCanal, definirStatus, remover,
  fecharPorCanal, reivindicarFechamento, destravar, abertos,
};
