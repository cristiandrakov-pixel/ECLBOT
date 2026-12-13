const { MessageFlags } = require('discord.js');
const { comoEmbed } = require('./texto');

/** Resposta privada que funciona antes ou depois de defer/reply. */
function responder(interaction, conteudo) {
  const payload = comoEmbed(conteudo);
  if (interaction.deferred && !interaction.replied && interaction.ephemeral) {
    return interaction.editReply(payload);
  }
  const privado = { ...payload, flags: MessageFlags.Ephemeral };
  return interaction.replied || interaction.deferred ? interaction.followUp(privado) : interaction.reply(privado);
}

const adiar = (interaction) => interaction.deferReply({ flags: MessageFlags.Ephemeral });

module.exports = { responder, adiar };
