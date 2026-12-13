// Gerador de embeds: o bot publica no canal escolhido, sempre no tema rosa.
const {
  AttachmentBuilder, ChannelSelectMenuBuilder, ChannelType, FileUploadBuilder, LabelBuilder,
  PermissionFlagsBits: P,
} = require('discord.js');
const { campo, criarModal, valor } = require('../../utils/modal');
const { exigir } = require('../../utils/permissoes');
const { responder, adiar } = require('../../utils/respostas');
const { criarEmbed, RODAPE } = require('../../utils/texto');

async function abrir(interaction) {
  if (!(await exigir(interaction, 'embeds'))) return;
  await interaction.showModal(
    criarModal('embed:enviar', '🌸 Gerador de Embed',
      new LabelBuilder().setLabel('Canal de destino').setChannelSelectMenuComponent(
        new ChannelSelectMenuBuilder().setCustomId('canal')
          .setChannelTypes(ChannelType.GuildText, ChannelType.GuildAnnouncement),
      ),
      campo('titulo', 'Título', { max: 250 }),
      campo('texto', 'Texto', { max: 4000, longo: true }),
      new LabelBuilder().setLabel('Imagem (opcional)').setFileUploadComponent(
        new FileUploadBuilder().setCustomId('imagem').setRequired(false).setMinValues(0).setMaxValues(1),
      ),
      campo('rodape', 'Rodapé (opcional)', { max: 200, obrigatorio: false }),
    ),
  );
}

async function enviar(interaction) {
  if (!(await exigir(interaction, 'embeds'))) return;
  await adiar(interaction);
  const canalId = interaction.fields.fields.get('canal').values[0];
  const canal = await interaction.client.channels.fetch(canalId).catch(() => null);
  // Ninguém publica através do bot onde não poderia escrever.
  if (!canal?.permissionsFor(interaction.member)?.has([P.ViewChannel, P.SendMessages])) {
    return responder(interaction, '❌ Você não pode publicar nesse canal.');
  }
  const imagem = interaction.fields.getUploadedFiles('imagem')?.first();
  if (imagem && (!imagem.contentType?.startsWith('image/') || imagem.size > 10 * 1024 * 1024)) {
    return responder(interaction, '❌ Envie uma imagem de até 10 MB.');
  }

  const embed = criarEmbed(valor(interaction, 'titulo') || '🌸')
    .setDescription(valor(interaction, 'texto') || '\u200b')
    .setFooter({ text: valor(interaction, 'rodape') || RODAPE });
  const payload = { embeds: [embed] };
  if (imagem) {
    const nome = `imagem.${imagem.contentType.split('/')[1].replace(/[^a-z0-9]/gi, '')}`;
    payload.files = [new AttachmentBuilder(imagem.url, { name: nome })];
    embed.setImage(`attachment://${nome}`);
  }
  try {
    await canal.send(payload);
  } catch (erro) {
    console.error('[embed]', erro.message);
    return responder(interaction, '❌ O bot não conseguiu enviar. Confira as permissões dele no canal.');
  }
  return responder(interaction, `✅ Embed publicado em <#${canal.id}>.`);
}

module.exports = {
  prefixo: 'embed',
  execute: (interaction, acao) => (acao === 'abrir' ? abrir(interaction) : enviar(interaction)),
};
