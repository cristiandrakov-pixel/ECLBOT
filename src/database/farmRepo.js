const db = require('./db');

const registrar = (dados) =>
  Number(db.prepare(`INSERT INTO farm (user_id, tipo, item, quantidade, unidades, comissao, comprador, parceria)
                     VALUES (@userId, @tipo, @item, @quantidade, @unidades, @comissao, @comprador, @parceria)`)
    .run({ unidades: null, comissao: null, comprador: null, parceria: null, ...dados }).lastInsertRowid);

/** Parte do vendedor acumulada na semana. */
const comissao = (userId) =>
  db.prepare('SELECT COALESCE(SUM(comissao), 0) AS total FROM farm WHERE user_id = ? AND resetado_em IS NULL')
    .get(userId).total;

/** Total vigente (não resetado) de um membro em um tipo. */
const total = (userId, tipo) =>
  db.prepare(`SELECT COALESCE(SUM(quantidade), 0) AS total FROM farm
              WHERE user_id = ? AND tipo = ? AND resetado_em IS NULL`).get(userId, tipo).total;

const porItem = (userId) =>
  db.prepare(`SELECT tipo, MIN(item) AS item, SUM(quantidade) AS total, SUM(unidades) AS unidades FROM farm
              WHERE user_id = ? AND resetado_em IS NULL
              GROUP BY tipo, lower(item) ORDER BY tipo, total DESC`).all(userId);

const ranking = (tipo) =>
  db.prepare(`SELECT user_id, SUM(quantidade) AS total, COUNT(*) AS registros FROM farm
              WHERE tipo = ? AND resetado_em IS NULL
              GROUP BY user_id ORDER BY total DESC LIMIT 10`).all(tipo);

const resetar = () => db.prepare('UPDATE farm SET resetado_em = unixepoch() WHERE resetado_em IS NULL').run().changes;

module.exports = { registrar, total, comissao, porItem, ranking, resetar };
