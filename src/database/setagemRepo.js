const db = require('./db');

/** Cria a solicitação; retorna null se o usuário já tem uma em aberto. */
function criar(dados) {
  const r = db
    .prepare(`INSERT OR IGNORE INTO setagens (user_id, passaporte, nome, telefone, recrutador)
              VALUES (@userId, @passaporte, @nome, @telefone, @recrutador)`)
    .run(dados);
  return r.changes ? Number(r.lastInsertRowid) : null;
}

const obter = (id) => db.prepare('SELECT * FROM setagens WHERE id = ?').get(id);
const remover = (id) => db.prepare('DELETE FROM setagens WHERE id = ?').run(id);
const definirStatus = (id, status) => db.prepare('UPDATE setagens SET status = ? WHERE id = ?').run(status, id);

/** Reserva a solicitação para um único gerente (evita aprovação dupla). */
const reivindicar = (id) =>
  db.prepare("UPDATE setagens SET status = 'processando' WHERE id = ? AND status = 'pendente'").run(id).changes === 1;

const destravar = () => db.prepare("UPDATE setagens SET status = 'pendente' WHERE status = 'processando'").run();

const donoDoPassaporte = (passaporte, userId) =>
  db.prepare('SELECT user_id FROM membros WHERE passaporte = ? AND user_id <> ?').get(passaporte, userId)?.user_id;

const aprovar = db.transaction((s, gerenteId) => {
  db.prepare(`INSERT INTO membros (user_id, passaporte, nome, telefone, recrutador, aprovado_por)
              VALUES (?, ?, ?, ?, ?, ?)
              ON CONFLICT (user_id) DO UPDATE SET passaporte = excluded.passaporte, nome = excluded.nome,
                telefone = excluded.telefone, recrutador = excluded.recrutador,
                aprovado_por = excluded.aprovado_por`)
    .run(s.user_id, s.passaporte, s.nome, s.telefone, s.recrutador, gerenteId);
  definirStatus(s.id, 'aprovada');
});

module.exports = { criar, obter, remover, definirStatus, reivindicar, destravar, donoDoPassaporte, aprovar };
