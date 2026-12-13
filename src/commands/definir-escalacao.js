const { ChannelType, SlashCommandBuilder } = require('discord.js');
const { exigir } = require('../utils/permissoes');
const { responder } = require('../utils/respostas');
const { definirCanal } = require('../utils/escalacao');

module.exports = {
  data: new SlashCommandBuilder()
    .setName('definir-escalacao')
    .setDescription('Define o canal fixo das escalações')
    .addChannelOption((o) => o.setName('canal').setDescription('Canal de escalação').setRequired(true)
      .addChannelTypes(ChannelType.GuildText)),
  async execute(interaction) {
    if (!(await exigir(interaction, 'acoes_gerenciar'))) return;
    const canal = interaction.options.getChannel('canal');
    definirCanal(canal.id);
    await responder(interaction, `✅ As escalações serão publicadas em <#${canal.id}>.`);
  },
};
