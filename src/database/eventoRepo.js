// Ações do calendário e listas rápidas.
const db = require('./db');

const criar = (dados) =>
  Number(db.prepare(`INSERT INTO eventos (tipo, nome, data, horario, vagas, observacao, criador_id)
                     VALUES (@tipo, @nome, @data, @horario, @vagas, @observacao, @criadorId)`).run(dados).lastInsertRowid);

const obter = (id) => db.prepare('SELECT * FROM eventos WHERE id = ?').get(id);
const remover = (id) => db.prepare('DELETE FROM eventos WHERE id = ?').run(id);
const definirMensagem = (id, canalId, mensagemId) =>
  db.prepare('UPDATE eventos SET canal_id = ?, mensagem_id = ? WHERE id = ?').run(canalId, mensagemId, id);
const definirStatus = (id, status) => db.prepare('UPDATE eventos SET status = ? WHERE id = ?').run(status, id);

const inscritos = (eventoId) =>
  db.prepare('SELECT user_id FROM inscritos WHERE evento_id = ? ORDER BY id').all(eventoId).map((l) => l.user_id);

/** Retorna 'ok', 'reserva', 'repetido' ou 'lotado'. */
const inscrever = db.transaction((evento, userId) => {
  const atuais = inscritos(evento.id);
  if (atuais.includes(userId)) return 'repetido';
  const cheio = atuais.length >= evento.vagas;
  if (cheio && evento.tipo === 'acao') return 'lotado';
  db.prepare('INSERT INTO inscritos (evento_id, user_id) VALUES (?, ?)').run(evento.id, userId);
  return cheio ? 'reserva' : 'ok';
});

/** Remove o membro; informa quem subiu da reserva, se alguém. */
const sair = db.transaction((evento, userId) => {
  const antes = inscritos(evento.id);
  const posicao = antes.indexOf(userId);
  if (posicao === -1) return { saiu: false };
  db.prepare('DELETE FROM inscritos WHERE evento_id = ? AND user_id = ?').run(evento.id, userId);
  const promovido = posicao < evento.vagas ? antes[evento.vagas] : undefined;
  return { saiu: true, promovido };
});

/** Ações ativas a partir de uma data (ISO). */
const acoesDesde = (dataISO) =>
  db.prepare(`SELECT * FROM eventos WHERE tipo = 'acao' AND status = 'aberto' AND data >= ?
              ORDER BY data, horario`).all(dataISO);

/** Ações ativas até uma data (ISO), inclusive. */
const acoesAte = (dataISO) =>
  db.prepare("SELECT * FROM eventos WHERE tipo = 'acao' AND status = 'aberto' AND data <= ?").all(dataISO);

module.exports = {
  criar, obter, remover, definirMensagem, definirStatus, inscritos, inscrever, sair, acoesDesde, acoesAte,
};
