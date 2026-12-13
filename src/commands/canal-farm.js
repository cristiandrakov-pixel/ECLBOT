// Cria o chat de farm de quem já era membro (ou cuja criação falhou).
const { SlashCommandBuilder } = require('discord.js');
const canaisFarm = require('../database/canalFarmRepo');
const { exigir } = require('../utils/permissoes');
const { garantirCanalFarm } = require('../utils/canais');
const { responder, adiar } = require('../utils/respostas');

module.exports = {
  data: new SlashCommandBuilder()
    .setName('canal-farm')
    .setDescription('Cria o chat individual de farm de um membro')
    .addUserOption((o) => o.setName('membro').setDescription('Membro').setRequired(true)),
  async execute(interaction) {
    if (!(await exigir(interaction, 'farm_gerenciar'))) return;
    await adiar(interaction);
    const usuario = interaction.options.getUser('membro');
    const membro = await interaction.guild.members.fetch(usuario.id).catch(() => null);
    if (!membro || usuario.bot) return responder(interaction, 'Membro inválido.');

    const cadastro = canaisFarm.membro(usuario.id);
    const canal = await garantirCanalFarm(
      interaction.guild, usuario.id, cadastro?.nome ?? membro.displayName, cadastro?.passaporte,
    );
    return responder(interaction, `✅ Chat de farm: <#${canal.id}>`);
  },
};
