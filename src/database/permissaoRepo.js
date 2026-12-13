const db = require('./db');

const definir = (acao, cargoId, modo) =>
  db.prepare(`INSERT INTO permissoes (acao, cargo_id, modo) VALUES (?, ?, ?)
              ON CONFLICT (acao, cargo_id) DO UPDATE SET modo = excluded.modo`).run(acao, cargoId, modo);
const remover = (acao, cargoId) =>
  db.prepare('DELETE FROM permissoes WHERE acao = ? AND cargo_id = ?').run(acao, cargoId).changes > 0;
const listar = (acao) => db.prepare('SELECT cargo_id, modo FROM permissoes WHERE acao = ?').all(acao);

module.exports = { definir, remover, listar };
