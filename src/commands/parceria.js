// Parcerias e seus descontos, usados na calculadora de vendas.
const { SlashCommandBuilder } = require('discord.js');
const farm = require('../database/farmRepo');
const { exigir } = require('../utils/permissoes');
const { responder } = require('../utils/respostas');
const { criarEmbed, limpar } = require('../utils/texto');

const nome = (o) => o.setName('nome').setDescription('Nome da parceria').setRequired(true).setMaxLength(60);

module.exports = {
  data: new SlashCommandBuilder()
    .setName('parceria')
    .setDescription('Gerencia as parcerias e descontos')
    .addSubcommand((s) => s.setName('adicionar').setDescription('Cria ou atualiza uma parceria').addStringOption(nome)
      .addIntegerOption((o) => o.setName('desconto').setDescription('Desconto em %').setRequired(true).setMinValue(1).setMaxValue(100)))
    .addSubcommand((s) => s.setName('remover').setDescription('Remove uma parceria').addStringOption(nome))
    .addSubcommand((s) => s.setName('listar').setDescription('Mostra as parcerias')),
  async execute(interaction) {
    const sub = interaction.options.getSubcommand();
    if (!(await exigir(interaction, sub === 'listar' ? 'farm_registrar' : 'farm_gerenciar'))) return;

    if (sub === 'listar') {
      const linhas = farm.parcerias().map((p) => `🩷 **${limpar(p.nome)}** ・ \`${p.desconto}%\``);
      return responder(interaction, {
        embeds: [criarEmbed('🎀 ・ Parcerias').setDescription(linhas.join('\n') || 'Nenhuma parceria cadastrada.')],
      });
    }

    const parceria = interaction.options.getString('nome').trim();
    if (sub === 'remover') {
      const ok = farm.removerParceria(parceria);
      return responder(interaction, ok ? '✅ Parceria removida.' : '❌ Parceria não encontrada.');
    }
    const existe = farm.parcerias().some((p) => p.nome.toLowerCase() === parceria.toLowerCase());
    if (!parceria || (!existe && farm.parcerias().length >= 25)) {
      return responder(interaction, '❌ Nome inválido ou limite de 25 parcerias atingido.');
    }
    const desconto = interaction.options.getInteger('desconto');
    farm.salvarParceria(parceria, desconto);
    return responder(interaction, `✅ **${limpar(parceria)}** com **${desconto}%** de desconto.`);
  },
};
