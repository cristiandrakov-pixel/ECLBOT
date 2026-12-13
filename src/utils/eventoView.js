// Monta o embed e os botões de uma ação ou lista.
const { ActionRowBuilder, ButtonBuilder, ButtonStyle } = require('discord.js');
const eventos = require('../database/eventoRepo');
const { curta, diaSemana } = require('./datas');
const { criarEmbed, barra, limpar, limitarLinhas } = require('./texto');

const botao = (id, texto, emoji, desativado) =>
  new ButtonBuilder().setCustomId(id).setLabel(texto).setEmoji(emoji).setStyle(ButtonStyle.Secondary).setDisabled(desativado);

const numerar = (ids) => ids.map((id, i) => `\`${String(i + 1).padStart(2, '0')}\` <@${id}>`);

function montarEvento(evento) {
  const todos = eventos.inscritos(evento.id);
  const titulares = todos.slice(0, evento.vagas);
  const reserva = todos.slice(evento.vagas);
  const travado = evento.status !== 'aberto';
  const acao = evento.tipo === 'acao';

  const lotada = titulares.length >= evento.vagas;
  const status = { cancelado: '✖️ Cancelada', encerrado: '🔒 Encerrada' }[evento.status]
    ?? (lotada ? '🎀 Lotada' : '🩷 Inscrições abertas');

  const campos = [
    ...(acao ? [{ name: '📅 Data', value: `${diaSemana(evento.data)}, ${curta(evento.data)}`, inline: true }] : []),
    { name: '🕒 Horário', value: `\`${evento.horario.replaceAll('`', '')}\``, inline: true },
    { name: '📌 Status', value: status, inline: true },
    ...(evento.observacao ? [{ name: '📝 Observações e armamento', value: limpar(evento.observacao).slice(0, 1024) }] : []),
    { name: `🌸 Escalados ・ ${titulares.length}/${evento.vagas}`, value: limitarLinhas(numerar(titulares), 1024) || '*Nenhum inscrito até o momento.*' },
    ...(reserva.length ? [{ name: `⏳ Reserva ・ ${reserva.length}`, value: limitarLinhas(numerar(reserva), 1024) }] : []),
  ];

  const embed = criarEmbed(`${acao ? '⚔️' : '🎯'} ・ ${evento.nome}`.slice(0, 256))
    .setDescription(`${barra(titulares.length, evento.vagas)} **${Math.max(evento.vagas - titulares.length, 0)}** vaga(s) disponível(is)`)
    .addFields(campos)
    .setFooter({ text: `🌸 ${acao ? 'Ação' : 'Lista'} #${evento.id}` });

  const prefixo = acao ? 'acao' : 'lista';
  const id = (nome) => `${prefixo}:${nome}:${evento.id}`;
  const linha = new ActionRowBuilder().addComponents(
    botao(id('entrar'), acao ? 'Participar' : 'Inscrever-se', '🩷', travado),
    botao(id('sair'), 'Sair da Lista', '🌸', travado),
    botao(id(acao ? 'cancelar' : 'encerrar'), acao ? 'Cancelar Ação' : 'Encerrar Lista', '🎀', travado),
  );

  return { embeds: [embed], components: [linha] };
}

module.exports = { montarEvento };
