const db = require('./db');

const registrar = (dados) =>
  db.prepare(`INSERT INTO farm (user_id, tipo, item, quantidade, observacao)
              VALUES (@userId, @tipo, @item, @quantidade, @observacao)`).run(dados);

/** Total vigente (não resetado) de um membro em um tipo. */
const total = (userId, tipo) =>
  db.prepare(`SELECT COALESCE(SUM(quantidade), 0) AS total FROM farm
              WHERE user_id = ? AND tipo = ? AND resetado_em IS NULL`).get(userId, tipo).total;

const porItem = (userId) =>
  db.prepare(`SELECT tipo, MIN(item) AS item, SUM(quantidade) AS total FROM farm
              WHERE user_id = ? AND resetado_em IS NULL
              GROUP BY tipo, lower(item) ORDER BY tipo, total DESC`).all(userId);

const ranking = (tipo) =>
  db.prepare(`SELECT user_id, SUM(quantidade) AS total, COUNT(*) AS registros FROM farm
              WHERE tipo = ? AND resetado_em IS NULL
              GROUP BY user_id ORDER BY total DESC LIMIT 10`).all(tipo);

const resetar = () => db.prepare('UPDATE farm SET resetado_em = unixepoch() WHERE resetado_em IS NULL').run().changes;

const parcerias = () => db.prepare('SELECT nome, desconto FROM parcerias ORDER BY nome').all();
const salvarParceria = (nome, desconto) =>
  db.prepare(`INSERT INTO parcerias (nome, desconto) VALUES (?, ?)
              ON CONFLICT (nome) DO UPDATE SET desconto = excluded.desconto`).run(nome, desconto);
const removerParceria = (nome) => db.prepare('DELETE FROM parcerias WHERE nome = ?').run(nome).changes > 0;

module.exports = { registrar, total, porItem, ranking, resetar, parcerias, salvarParceria, removerParceria };
