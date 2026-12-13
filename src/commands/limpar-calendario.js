const { SlashCommandBuilder } = require('discord.js');
const config = require('../config');
const eventos = require('../database/eventoRepo');
const { exigir } = require('../utils/permissoes');
const { responder, adiar } = require('../utils/respostas');
const { enviarLog } = require('../utils/logs');
const { montarEvento } = require('../utils/eventoView');
const { atualizarCalendario } = require('../utils/calendario');
const { criarEmbed } = require('../utils/texto');
const { hojeISO, inicioSemana, somarDias } = require('../utils/datas');

module.exports = {
  data: new SlashCommandBuilder()
    .setName('limpar-calendario')
    .setDescription('Reseta a agenda da semana')
    .addBooleanOption((o) => o.setName('incluir_futuras').setDescription('Apagar também as próximas semanas')),
  async execute(interaction) {
    if (!(await exigir(interaction, 'acoes_gerenciar'))) return;
    await adiar(interaction);

    const limite = interaction.options.getBoolean('incluir_futuras')
      ? '9999-12-31'
      : somarDias(inicioSemana(hojeISO()), 6);
    const acoes = eventos.acoesAte(limite);

    for (const acao of acoes) {
      eventos.definirStatus(acao.id, 'encerrado');
      if (!acao.mensagem_id) continue;
      // Desativa os botões da publicação original, se ela ainda existir.
      const canal = await interaction.client.channels.fetch(acao.canal_id).catch(() => null);
      await canal?.messages.edit(acao.mensagem_id, montarEvento(eventos.obter(acao.id))).catch(() => {});
    }

    await atualizarCalendario(interaction.client);
    await enviarLog(interaction.client, config.canalLogAcoes, {
      embeds: [criarEmbed('🌸 ・ Calendário reiniciado').addFields(
        { name: 'Responsável', value: `<@${interaction.user.id}>`, inline: true },
        { name: 'Ações removidas', value: `\`${acoes.length}\``, inline: true },
      )],
    });
    await responder(interaction, `✅ ${acoes.length} ações removidas do calendário.`);
  },
};
