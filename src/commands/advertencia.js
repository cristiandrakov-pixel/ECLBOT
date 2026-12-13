const { SlashCommandBuilder } = require('discord.js');
const config = require('../config');
const advertencias = require('../database/advertenciaRepo');
const { exigir } = require('../utils/permissoes');
const { descrever } = require('../utils/advertencia');
const { responder, adiar } = require('../utils/respostas');
const { enviarLog } = require('../utils/logs');
const { criarEmbed, limpar, limitarLinhas } = require('../utils/texto');

const membroObrigatorio = (o) => o.setName('membro').setDescription('Membro').setRequired(true);

module.exports = {
  data: new SlashCommandBuilder()
    .setName('advertencia')
    .setDescription('Advertências (bloqueiam inscrição em ações)')
    .addSubcommand((s) => s.setName('dar').setDescription('Advertir um membro')
      .addUserOption(membroObrigatorio)
      .addStringOption((o) => o.setName('motivo').setDescription('Motivo').setRequired(true).setMaxLength(300))
      .addIntegerOption((o) => o.setName('dias').setDescription('Duração; vazio = até remover').setMinValue(1).setMaxValue(365)))
    .addSubcommand((s) => s.setName('remover').setDescription('Remove as advertências ativas').addUserOption(membroObrigatorio))
    .addSubcommand((s) => s.setName('listar').setDescription('Lista as advertências ativas')
      .addUserOption((o) => o.setName('membro').setDescription('Vazio = você'))),
  async execute(interaction) {
    const sub = interaction.options.getSubcommand();
    const alvo = interaction.options.getUser('membro') ?? interaction.user;
    // Qualquer um pode consultar as próprias advertências.
    const propria = sub === 'listar' && alvo.id === interaction.user.id;
    if (!propria && !(await exigir(interaction, 'advertir'))) return;
    await adiar(interaction);

    if (sub === 'listar') {
      const linhas = advertencias.ativas(alvo.id).map(descrever);
      return responder(interaction, {
        embeds: [criarEmbed('🌸 ・ Histórico de Advertências').setDescription(`**Membro:** <@${alvo.id}>\n\n${limitarLinhas(linhas, 1800) || 'Nenhuma advertência ativa.'}`)],
      });
    }

    let registro;
    if (sub === 'dar') {
      if (alvo.bot) return responder(interaction, '❌ Não é possível advertir um bot.');
      const motivo = limpar(interaction.options.getString('motivo'));
      const dias = interaction.options.getInteger('dias');
      advertencias.criar(alvo.id, interaction.options.getString('motivo'), interaction.user.id, dias);
      registro = criarEmbed('🎀 ・ Advertência aplicada').addFields(
        { name: 'Membro', value: `<@${alvo.id}>`, inline: true },
        { name: 'Aplicada por', value: `<@${interaction.user.id}>`, inline: true },
        { name: 'Prazo', value: dias ? `${dias} dia(s)` : 'Até ser removida', inline: true },
        { name: 'Motivo', value: motivo.slice(0, 1024) },
        { name: 'Restrição', value: 'Inscrição em ações e listas bloqueada.' },
      );
      await alvo.send({ embeds: [registro] }).catch(() => {});
    } else {
      if (!advertencias.remover(alvo.id, interaction.user.id)) return responder(interaction, 'Este membro não possui advertências ativas.');
      registro = criarEmbed('🩷 ・ Advertências removidas').addFields(
        { name: 'Membro', value: `<@${alvo.id}>`, inline: true },
        { name: 'Removidas por', value: `<@${interaction.user.id}>`, inline: true },
      );
    }
    await enviarLog(interaction.client, config.canalLogAcoes, { embeds: [registro] });
    return responder(interaction, { embeds: [registro] });
  },
};
