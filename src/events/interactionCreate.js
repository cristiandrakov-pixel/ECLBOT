// Roteador central de comandos, botões, menus e modals.
const { Events } = require('discord.js');
const config = require('../config');
const { responder } = require('../utils/respostas');

module.exports = {
  name: Events.InteractionCreate,
  async execute(interaction) {
    if (interaction.guildId !== config.guildId) return;

    try {
      if (interaction.isChatInputCommand()) {
        await interaction.client.commands.get(interaction.commandName)?.execute(interaction);
        return;
      }
      if (interaction.isMessageComponent() || interaction.isModalSubmit()) {
        const [prefixo, acao, arg] = interaction.customId.split(':');
        await interaction.client.components.get(prefixo)?.execute(interaction, acao, arg);
      }
    } catch (erro) {
      console.error(`[interação ${interaction.customId ?? interaction.commandName}]`, erro);
      await responder(interaction, '❌ Ocorreu um erro. Tente novamente ou avise a gerência.').catch(() => {});
    }
  },
};
