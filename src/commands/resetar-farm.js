const { ActionRowBuilder, ButtonBuilder, ButtonStyle, SlashCommandBuilder } = require('discord.js');
const { exigir } = require('../utils/permissoes');
const { responder } = require('../utils/respostas');

module.exports = {
  data: new SlashCommandBuilder().setName('resetar-farm').setDescription('Zera as metas semanais'),
  async execute(interaction) {
    if (!(await exigir(interaction, 'farm_gerenciar'))) return;
    await responder(interaction, {
      content: '⚠️ Deseja zerar o farm e as vendas de **todos** os membros?\nO histórico permanece guardado no banco.',
      components: [new ActionRowBuilder().addComponents(
        new ButtonBuilder().setCustomId('farm:reset:sim').setLabel('Zerar metas').setEmoji('🩷').setStyle(ButtonStyle.Secondary),
        new ButtonBuilder().setCustomId('farm:reset:nao').setLabel('Cancelar').setEmoji('🎀').setStyle(ButtonStyle.Secondary),
      )],
    });
  },
};
