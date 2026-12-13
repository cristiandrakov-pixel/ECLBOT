const db = require('./db');

const VIGENTE = 'removida_por IS NULL AND (expira_em IS NULL OR expira_em > unixepoch())';

const criar = (userId, motivo, autorId, dias) =>
  db.prepare(`INSERT INTO advertencias (user_id, motivo, autor_id, expira_em)
              VALUES (?, ?, ?, unixepoch() + ?)`).run(userId, motivo, autorId, dias ? dias * 86400 : null);
const ativas = (userId) => db.prepare(`SELECT * FROM advertencias WHERE user_id = ? AND ${VIGENTE} ORDER BY id`).all(userId);
const remover = (userId, autorId) =>
  db.prepare(`UPDATE advertencias SET removida_por = ? WHERE user_id = ? AND ${VIGENTE}`).run(autorId, userId).changes;

module.exports = { criar, ativas, remover };
