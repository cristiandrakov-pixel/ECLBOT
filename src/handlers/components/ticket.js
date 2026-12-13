// Abertura e fechamento (com transcript) de tickets.
const {
  ActionRowBuilder, AttachmentBuilder, ButtonBuilder, ButtonStyle, ChannelType,
} = require('discord.js');
const config = require('../../config');
const tickets = require('../../database/ticketRepo');
const { pode, cargosDe } = require('../../utils/permissoes');
const { sobrescritas } = require('../../utils/canais');
const { responder, adiar } = require('../../utils/respostas');
const { enviarLog } = require('../../utils/logs');
const { criarEmbed } = require('../../utils/texto');
const { CATEGORIAS } = require('../../utils/categorias');

async function abrir(interaction) {
  const categoria = interaction.values[0];
  const info = CATEGORIAS[categoria];
  // Redesenha o painel para o menu voltar a ficar sem seleção.
  await interaction.update({ components: interaction.message.components });

  const userId = interaction.user.id;
  const anterior = tickets.aberto(userId, categoria);
  if (anterior?.canal_id) {
    const existe = await interaction.guild.channels.fetch(anterior.canal_id).catch(() => null);
    if (existe) return responder(interaction, `Você já tem um ticket aberto: <#${anterior.canal_id}>`);
    tickets.fecharPorCanal(anterior.canal_id);
  }

  const id = tickets.reservar(userId, categoria);
  if (!id) return responder(interaction, '⏳ Seu ticket já está sendo criado.');

  let canal;
  try {
    canal = await interaction.guild.channels.create({
      name: `${categoria}-${String(id).padStart(4, '0')}`,
      type: ChannelType.GuildText,
      parent: config.categoriaTickets,
      permissionOverwrites: sobrescritas(interaction.guild, userId, 'tickets_atender'),
    });
    tickets.definirCanal(id, canal.id);

    const equipe = cargosDe('tickets_atender');
    await canal.send({
      content: [`<@${userId}>`, ...equipe.map((c) => `<@&${c}>`)].join(' '),
      allowedMentions: { users: [userId], roles: equipe },
      embeds: [criarEmbed(`${info.emoji} ・ ${info.nome}`)
        .setDescription(`Olá, <@${userId}>! Seu atendimento foi aberto.\n\n### Para agilizar\n- Explique o assunto com detalhes\n- Envie prints ou comprovantes, se houver\n- Aguarde o retorno da equipe`)
        .addFields(
          { name: '🎫 Protocolo', value: `\`#${String(id).padStart(4, '0')}\``, inline: true },
          { name: '👤 Solicitante', value: `<@${userId}>`, inline: true },
          { name: '📌 Status', value: '🩷 Em aberto', inline: true },
        )],
      components: [new ActionRowBuilder().addComponents(
        new ButtonBuilder().setCustomId('ticket:fechar').setLabel('Fechar Ticket').setEmoji('🎀').setStyle(ButtonStyle.Secondary),
      )],
    });
  } catch (erro) {
    console.error('[ticket]', erro);
    await canal?.delete().catch(() => {});
    tickets.remover(id);
    return responder(interaction, '❌ Não consegui criar o canal. Avise a gerência.');
  }
  return responder(interaction, `✅ Seu atendimento foi aberto em <#${canal.id}>.`);
}

/** Busca o histórico (até 2000 mensagens), em ordem cronológica. */
async function historico(canal) {
  const todas = [];
  let before;
  while (todas.length < 2000) {
    const lote = await canal.messages.fetch({ limit: 100, before });
    todas.push(...lote.values());
    if (lote.size < 100) break;
    before = lote.last().id;
  }
  return todas.reverse();
}

function formatar(msg) {
  const partes = [msg.content];
  for (const e of msg.embeds) partes.push(`[embed] ${e.title ?? ''} ${e.description ?? ''}`);
  for (const a of msg.attachments.values()) partes.push(`[anexo] ${a.name} ${a.url}`);
  const data = msg.createdAt.toLocaleString('pt-BR', { timeZone: config.timezone });
  return `[${data}] ${msg.author.tag}: ${partes.filter(Boolean).join('\n    ')}`;
}

async function fechar(interaction, confirmado) {
  const ticket = tickets.porCanal(interaction.channelId);
  if (!ticket) return responder(interaction, 'Este canal não é um ticket ativo.');
  if (ticket.user_id !== interaction.user.id && !pode(interaction, 'tickets_atender')) {
    return responder(interaction, '⛔ Apenas o autor ou a equipe de atendimento pode fechar.');
  }
  if (!confirmado) {
    return responder(interaction, {
      content: '⚠️ Deseja encerrar o atendimento?\nO histórico será salvo e o canal, apagado.',
      components: [new ActionRowBuilder().addComponents(
        new ButtonBuilder().setCustomId('ticket:confirmar').setLabel('Confirmar').setEmoji('🩷').setStyle(ButtonStyle.Secondary),
      )],
    });
  }

  await adiar(interaction);
  if (!tickets.reivindicarFechamento(ticket.id)) return responder(interaction, 'Fechamento já em andamento.');

  try {
    const mensagens = await historico(interaction.channel);
    const participantes = [...new Set(mensagens.filter((m) => !m.author.bot).map((m) => m.author.tag))];
    const abertura = new Date(ticket.criado_em * 1000).toLocaleString('pt-BR', { timeZone: config.timezone });
    const texto = [
      `TICKET #${ticket.id} — ${CATEGORIAS[ticket.categoria].nome}`,
      `Autor: ${ticket.user_id}`,
      `Aberto em: ${abertura}`,
      `Fechado por: ${interaction.user.tag}`,
      `Mensagens: ${mensagens.length}`,
      `Participantes: ${participantes.join(', ') || '—'}`,
      '-'.repeat(60),
      ...mensagens.map(formatar),
    ].join('\n');

    const enviado = await enviarLog(interaction.client, config.canalLogTickets, {
      embeds: [criarEmbed('🎫 ・ Atendimento encerrado').addFields(
        { name: 'Protocolo', value: `\`#${String(ticket.id).padStart(4, '0')}\``, inline: true },
        { name: 'Categoria', value: CATEGORIAS[ticket.categoria].nome, inline: true },
        { name: 'Mensagens', value: `\`${mensagens.length}\``, inline: true },
        { name: 'Solicitante', value: `<@${ticket.user_id}>`, inline: true },
        { name: 'Encerrado por', value: `<@${interaction.user.id}>`, inline: true },
        { name: 'Aberto em', value: `<t:${ticket.criado_em}:f>`, inline: true },
      )],
      files: [new AttachmentBuilder(Buffer.from(texto, 'utf8'), { name: `ticket-${ticket.id}.txt` })],
    });
    // Sem transcript salvo, o canal não é apagado.
    if (!enviado) throw new Error('Canal de log indisponível');

    await interaction.channel.delete(`Ticket fechado por ${interaction.user.tag}`);
    tickets.definirStatus(ticket.id, 'fechado');
  } catch (erro) {
    console.error('[ticket]', erro);
    tickets.definirStatus(ticket.id, 'aberto');
    await responder(interaction, '❌ Não foi possível fechar. Confira o canal de logs e as permissões do bot.');
  }
}

module.exports = {
  prefixo: 'ticket',
  execute(interaction, acao) {
    if (acao === 'abrir') return abrir(interaction);
    return fechar(interaction, acao === 'confirmar');
  },
};
