// Botões da escalação criada na hora (/escalacao-agora).
const { EmbedBuilder } = require('discord.js');
const config = require('../../config');
const eventos = require('../../database/eventoRepo');
const { exigir } = require('../../utils/permissoes');
const { responder } = require('../../utils/respostas');
const { enviarLog } = require('../../utils/logs');
const { barrarAdvertido } = require('../../utils/advertencia');
const { aviso } = require('../../utils/texto');
const { montarEvento } = require('../../utils/eventoView');

module.exports = {
  prefixo: 'lista',
  async execute(interaction, acao, arg) {
    if (acao === 'encerrar' && !(await exigir(interaction, 'acoes_gerenciar'))) return;
    if (acao === 'entrar' && !(await exigir(interaction, 'acoes_participar'))) return;
    if (acao === 'entrar' && (await barrarAdvertido(interaction))) return;

    const evento = eventos.obter(Number(arg));
    if (!evento || evento.status !== 'aberto') return responder(interaction, 'Essa escalação já foi encerrada.');
    const userId = interaction.user.id;

    if (acao === 'encerrar') {
      eventos.definirStatus(evento.id, 'encerrado');
      const tela = montarEvento(eventos.obter(evento.id));
      await interaction.update(tela);
      const registro = EmbedBuilder.from(tela.embeds[0])
        .addFields({ name: '📌 Escalação final encerrada por', value: `<@${userId}>` })
        .setTimestamp();
      if (!(await enviarLog(interaction.client, config.canalLogAcoes, { embeds: [registro] }))) {
        await responder(interaction, '⚠️ Escalação encerrada, mas o canal de log está indisponível.');
      }
      return;
    }

    if (acao === 'entrar') {
      const resultado = eventos.inscrever(evento, userId);
      if (resultado === 'repetido') return responder(interaction, 'Você já está na escalação.');
      await interaction.update(montarEvento(evento));
      if (resultado === 'reserva') await responder(interaction, '⚠️ Escalação cheia: você entrou na **reserva**.');
      return;
    }

    const { saiu, promovido } = eventos.sair(evento, userId);
    if (!saiu) return responder(interaction, 'Você não está na escalação.');
    await interaction.update(montarEvento(evento));
    if (promovido) {
      await interaction.followUp({
        content: `<@${promovido}>`,
        embeds: [aviso('✅ Uma vaga abriu: você saiu da reserva e agora é **titular**.')],
        allowedMentions: { users: [promovido] },
      });
    }
  },
};
