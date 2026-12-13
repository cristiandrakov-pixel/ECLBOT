const { ChannelType, SlashCommandBuilder } = require('discord.js');
const paineis = require('../database/painelRepo');
const { exigir } = require('../utils/permissoes');
const { responder } = require('../utils/respostas');

module.exports = {
  data: new SlashCommandBuilder()
    .setName('definir-vendas')
    .setDescription('Define o canal dos registros de venda')
    .addChannelOption((o) => o.setName('canal').setDescription('Canal de vendas').setRequired(true)
      .addChannelTypes(ChannelType.GuildText)),
  async execute(interaction) {
    if (!(await exigir(interaction, 'farm_gerenciar'))) return;
    const canal = interaction.options.getChannel('canal');
    paineis.salvar('log_vendas', canal.id, '');
    await responder(interaction, `✅ Os registros de venda irão para <#${canal.id}>.`);
  },
};
