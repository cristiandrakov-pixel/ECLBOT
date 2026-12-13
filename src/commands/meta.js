const { SlashCommandBuilder } = require('discord.js');
const farm = require('../database/farmRepo');
const { exigir } = require('../utils/permissoes');
const { responder } = require('../utils/respostas');
const { criarEmbed, limpar, numero, limitarLinhas } = require('../utils/texto');

module.exports = {
  data: new SlashCommandBuilder()
    .setName('meta')
    .setDescription('Consulta o total individual da semana')
    .addUserOption((o) => o.setName('membro').setDescription('Outro membro (exige permissão)')),
  async execute(interaction) {
    const alvo = interaction.options.getUser('membro') ?? interaction.user;
    const permissao = alvo.id === interaction.user.id ? 'farm_registrar' : 'farm_gerenciar';
    if (!(await exigir(interaction, permissao))) return;

    const itens = farm.porItem(alvo.id);
    const lista = (tipo, prefixo) =>
      limitarLinhas(itens.filter((i) => i.tipo === tipo).map(
        (i) => `${limpar(i.item)}: ${i.unidades ? `${numero(i.unidades)} un. ・ ` : ''}${prefixo}${numero(i.total)}`,
      ), 1024) || '—';

    await responder(interaction, {
      embeds: [criarEmbed('🌸 ・ Relatório da Semana')
        .setDescription(`**Membro:** <@${alvo.id}>`)
        .setThumbnail(alvo.displayAvatarURL())
        .addFields(
          { name: '🌸 Farm total', value: `\`${numero(farm.total(alvo.id, 'farm'))}\``, inline: true },
          { name: '🎀 Vendas total', value: `\`R$ ${numero(farm.total(alvo.id, 'venda'))}\``, inline: true },
          { name: '🩷 Sua parte nas vendas', value: `\`R$ ${numero(farm.comissao(alvo.id))}\``, inline: true },
          { name: '📦 Farm por item', value: lista('farm', '') },
          { name: '🩷 Vendas por item', value: lista('venda', 'R$ ') },
        )],
    });
  },
};
