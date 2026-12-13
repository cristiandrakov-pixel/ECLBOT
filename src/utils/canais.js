// Canais privados (tickets e chats de farm).
const {
  ActionRowBuilder, ButtonBuilder, ButtonStyle, ChannelType, OverwriteType, PermissionFlagsBits: P,
} = require('discord.js');
const config = require('../config');
const canaisFarm = require('../database/canalFarmRepo');
const tickets = require('../database/ticketRepo');
const { criarEmbed } = require('./texto');
const { cargosDe } = require('./permissoes');

const ACESSO = [P.ViewChannel, P.SendMessages, P.ReadMessageHistory, P.AttachFiles, P.EmbedLinks];

/** Visível só para o dono, os cargos com a permissão e o bot. */
function sobrescritas(guild, donoId, permissao) {
  const cargos = cargosDe(permissao).filter((id) => id !== guild.roles.everyone.id && guild.roles.cache.has(id));
  return [
    { id: guild.roles.everyone.id, type: OverwriteType.Role, deny: [P.ViewChannel] },
    { id: donoId, type: OverwriteType.Member, allow: ACESSO },
    ...cargos.map((id) => ({ id, type: OverwriteType.Role, allow: ACESSO })),
    { id: guild.client.user.id, type: OverwriteType.Member, allow: [...ACESSO, P.ManageChannels] },
  ];
}

async function criar(guild, userId, nome, passaporte) {
  const permissionOverwrites = sobrescritas(guild, userId, 'farm_gerenciar');
  const atual = canaisFarm.obter(userId);
  const existente = atual && (await guild.channels.fetch(atual).catch(() => null));
  if (existente) {
    await existente.permissionOverwrites.set(permissionOverwrites);
    return existente;
  }

  const canal = await guild.channels.create({
    name: `farm-${nome}${passaporte ? `-${passaporte}` : ''}`.slice(0, 100),
    type: ChannelType.GuildText,
    parent: config.categoriaFarm,
    permissionOverwrites,
  });
  canaisFarm.salvar(userId, canal.id);
  await canal.send({
    content: `<@${userId}>`,
    allowedMentions: { users: [userId] },
    embeds: [criarEmbed('🌸 ・ Seu Chat de Farm').setDescription(
      'Este é o seu espaço individual na facção.\n\n### Como registrar\n1. Envie o **comprovante** (print) neste canal\n2. Clique em **Registrar Farm / Venda**\n3. Informe o item e a quantidade\n\n-# Visível apenas para você e a gerência.',
    )],
    components: [new ActionRowBuilder().addComponents(
      new ButtonBuilder().setCustomId('farm:abrir').setLabel('Registrar Farm / Venda').setEmoji('🌸').setStyle(ButtonStyle.Secondary),
    )],
  }).catch((erro) => console.error('[canal farm]', erro.message));
  return canal;
}

// Evita dois canais para o mesmo membro em pedidos simultâneos.
const emAndamento = new Map();

function garantirCanalFarm(guild, userId, nome, passaporte) {
  if (!emAndamento.has(userId)) {
    emAndamento.set(userId, criar(guild, userId, nome, passaporte).finally(() => emAndamento.delete(userId)));
  }
  return emAndamento.get(userId);
}

/** Reaplica o acesso nos canais existentes após mudança de permissão. Retorna o nº de falhas. */
async function sincronizarCanais(guild, permissao) {
  const alvos = {
    farm_gerenciar: () => canaisFarm.todos(),
    tickets_atender: () => tickets.abertos(),
  }[permissao]?.() ?? [];

  let falhas = 0;
  for (const { user_id: userId, canal_id: canalId } of alvos) {
    try {
      const canal = await guild.channels.fetch(canalId);
      await canal.permissionOverwrites.set(sobrescritas(guild, userId, permissao));
    } catch (erro) {
      falhas++;
      console.error('[sincronizar]', erro.message);
    }
  }
  return falhas;
}

module.exports = { sobrescritas, garantirCanalFarm, sincronizarCanais };
