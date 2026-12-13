const { SlashCommandBuilder } = require('discord.js');
const farm = require('../database/farmRepo');
const { exigir } = require('../utils/permissoes');
const { criarEmbed, numero } = require('../utils/texto');

module.exports = {
  data: new SlashCommandBuilder()
    .setName('ranking')
    .setDescription('Top 10 membros da semana')
    .addStringOption((o) => o.setName('tipo').setDescription('Padrão: farm').addChoices(
      { name: 'Farm', value: 'farm' },
      { name: 'Vendas', value: 'venda' },
    )),
  async execute(interaction) {
    if (!(await exigir(interaction, 'farm_registrar'))) return;
    const tipo = interaction.options.getString('tipo') ?? 'farm';
    const prefixo = tipo === 'venda' ? 'R$ ' : '';
    const linhas = farm.ranking(tipo).map(
      (l, i) => `${['💖', '💗', '🩷'][i] ?? '🌸'} **${i + 1}º** <@${l.user_id}>\n> **${prefixo}${numero(l.total)}** ・ ${l.registros} registros`,
    );
    await interaction.reply({
      embeds: [criarEmbed(`👑 ・ Top 10 Semanal ・ ${tipo === 'farm' ? 'Farm' : 'Vendas'}`)
        .setThumbnail(interaction.guild.iconURL())
        .setDescription(linhas.join('\n') || '*Nenhum registro nesta semana.*')],
    });
  },
};
