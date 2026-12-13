// Painel do calendário semanal (Segunda a Domingo).
const { ActionRowBuilder, ButtonBuilder, ButtonStyle, RESTJSONErrorCodes } = require('discord.js');
const config = require('../config');
const eventos = require('../database/eventoRepo');
const paineis = require('../database/painelRepo');
const datas = require('./datas');
const { criarEmbed, limpar, limitarLinhas } = require('./texto');

const linhaAcao = (a) => {
  const link = a.mensagem_id
    ? ` · [ver](https://discord.com/channels/${config.guildId}/${a.canal_id}/${a.mensagem_id})`
    : '';
  return `> \`${a.horario}\` **${limpar(a.nome)}** · 👥 ${a.vagas}${link}`;
};

function montarCalendario() {
  const segunda = datas.inicioSemana(datas.hojeISO());
  const domingo = datas.somarDias(segunda, 6);
  const acoes = eventos.acoesDesde(segunda);

  const campos = Array.from({ length: 7 }, (_, i) => {
    const dia = datas.somarDias(segunda, i);
    const linhas = acoes.filter((a) => a.data === dia).map(linhaAcao);
    const marca = dia === datas.hojeISO() ? ' ・ HOJE 🎀' : '';
    const icone = linhas.length ? '🩷' : '🌸';
    return { name: `${icone} ${datas.diaSemana(dia)} ・ ${datas.curta(dia)}${marca}`, value: limitarLinhas(linhas, 650) || '*Nenhuma ação programada.*' };
  });

  const futuras = acoes
    .filter((a) => a.data > domingo)
    .map((a) => `${datas.curta(a.data)} ${linhaAcao(a)}`);
  if (futuras.length) campos.push({ name: '🔮 Próximas semanas', value: limitarLinhas(futuras, 650) });

  const embed = criarEmbed('🌸 ・ Calendário Semanal de Ações')
    .setDescription(`**Período:** ${datas.curta(segunda)} a ${datas.curta(domingo)}\n**Ações na semana:** \`${acoes.filter((a) => a.data <= domingo).length}\``)
    .addFields(campos);
  const linha = new ActionRowBuilder().addComponents(
    new ButtonBuilder().setCustomId('acao:agendar').setLabel('Agendar Nova Ação').setEmoji('🌸').setStyle(ButtonStyle.Secondary),
    new ButtonBuilder().setCustomId('acao:listarcancelar').setLabel('Cancelar Ação').setEmoji('🎀').setStyle(ButtonStyle.Secondary),
  );
  return { embeds: [embed], components: [linha] };
}

// Fila para que edições simultâneas não se sobrescrevam fora de ordem.
let fila = Promise.resolve();

function atualizarCalendario(client) {
  fila = fila.then(async () => {
    const painel = paineis.obter('calendario');
    if (!painel) return;
    try {
      const canal = await client.channels.fetch(painel.canal_id);
      await canal.messages.edit(painel.mensagem_id, montarCalendario());
    } catch (erro) {
      const { UnknownChannel, UnknownMessage } = RESTJSONErrorCodes;
      if ([UnknownChannel, UnknownMessage].includes(erro.code)) paineis.remover('calendario');
      else console.error('[calendário]', erro.message);
    }
  }).catch((erro) => console.error('[calendário]', erro));
  return fila;
}

module.exports = { montarCalendario, atualizarCalendario };
