const advertencias = require('../database/advertenciaRepo');
const { responder } = require('./respostas');
const { limpar } = require('./texto');

const descrever = (a) =>
  `• ${limpar(a.motivo)} — por <@${a.autor_id}> em <t:${a.criado_em}:d> ` +
  (a.expira_em ? `(até <t:${a.expira_em}:f>)` : '(sem prazo)');

/** Retorna true (e avisa) se o usuário tiver advertência ativa. */
async function barrarAdvertido(interaction) {
  const ativas = advertencias.ativas(interaction.user.id);
  if (!ativas.length) return false;
  await responder(interaction, `🚫 Você tem advertência ativa e não pode se inscrever.\n${descrever(ativas.at(-1))}`);
  return true;
}

module.exports = { descrever, barrarAdvertido };
