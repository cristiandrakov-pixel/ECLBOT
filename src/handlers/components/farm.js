// Registro de farm/venda e confirmação do reset semanal.
const {
  AttachmentBuilder, EmbedBuilder, FileUploadBuilder, LabelBuilder,
} = require('discord.js');
const config = require('../../config');
const farm = require('../../database/farmRepo');
const paineis = require('../../database/painelRepo');
const { campo, criarModal, valor } = require('../../utils/modal');
const { exigir } = require('../../utils/permissoes');
const { responder, adiar } = require('../../utils/respostas');
const { enviarLog } = require('../../utils/logs');
const { criarEmbed, aviso, limpar, numero, lerQuantidade } = require('../../utils/texto');

// Vendas têm canal próprio (/definir-vendas); sem ele, usam o log de farm.
const canalDoTipo = (tipo) => (tipo === 'venda' && paineis.obter('log_vendas')?.canal_id) || config.canalLogFarm;

async function abrirModal(interaction, tipo) {
  if (!(await exigir(interaction, 'farm_registrar'))) return;
  const venda = tipo === 'venda';
  await interaction.showModal(
    criarModal(`farm:enviar:${tipo}`, venda ? '🎀 Registro de Venda' : '🌸 Registro de Farm',
      campo('item', venda ? 'Produto vendido' : 'Item entregue', { max: 60 }),
      campo('quantidade', venda ? 'Valor total recebido' : 'Quantidade', { max: 20, exemplo: 'Ex: 1500' }),
      new LabelBuilder().setLabel('Imagem do comprovante').setFileUploadComponent(
        new FileUploadBuilder().setCustomId('imagem').setRequired(false).setMinValues(0).setMaxValues(1),
      ),
    ),
  );
}

async function enviar(interaction, tipo) {
  await adiar(interaction);
  const item = valor(interaction, 'item');
  const quantidade = lerQuantidade(valor(interaction, 'quantidade'));
  const imagem = interaction.fields.getUploadedFiles('imagem')?.first();
  if (!item) return responder(interaction, '❌ Informe o item.');
  if (!quantidade) return responder(interaction, '❌ Quantidade inválida. Use um número inteiro positivo.');
  if (imagem && !imagem.contentType?.startsWith('image/')) return responder(interaction, '❌ O comprovante precisa ser uma imagem.');
  if (imagem && imagem.size > 10 * 1024 * 1024) return responder(interaction, '❌ A imagem deve ter no máximo 10 MB.');

  const userId = interaction.user.id;
  const { lastInsertRowid } = farm.registrar({ userId, tipo, item, quantidade, observacao: null });

  const prefixo = tipo === 'venda' ? 'R$ ' : '';
  const embed = criarEmbed(tipo === 'farm' ? '🌸 ・ Comprovante de Farm' : '🎀 ・ Comprovante de Venda')
    .setDescription(`**Protocolo:** \`#${String(lastInsertRowid).padStart(4, '0')}\`\n**Membro:** <@${userId}>`)
    .setThumbnail(interaction.user.displayAvatarURL())
    .addFields(
      { name: '📦 Item', value: limpar(item), inline: true },
      { name: tipo === 'farm' ? '🧮 Quantidade' : '🩷 Valor', value: `\`${prefixo}${numero(quantidade)}\``, inline: true },
      { name: '📈 Acumulado na semana', value: `\`${prefixo}${numero(farm.total(userId, tipo))}\``, inline: true },
    );
  // A imagem é reenviada como anexo do log: o link original do modal expira.
  const registro = { embeds: [embed] };
  if (imagem) {
    const nome = `comprovante.${imagem.contentType.split('/')[1].replace(/[^a-z0-9]/gi, '')}`;
    registro.files = [new AttachmentBuilder(imagem.url, { name: nome })];
    registro.embeds = [EmbedBuilder.from(embed).setImage(`attachment://${nome}`)];
    embed.setImage(imagem.url);
  }

  const logado = await enviarLog(interaction.client, canalDoTipo(tipo), registro);
  if (!logado) embed.addFields({ name: '🎀 Atenção', value: 'O canal de logs está indisponível.' });
  return responder(interaction, { embeds: [embed] });
}

async function reset(interaction, arg) {
  if (!(await exigir(interaction, 'farm_gerenciar'))) return;
  if (arg !== 'sim') return interaction.update({ embeds: [aviso('Operação cancelada. Nenhum dado foi alterado.')], components: [] });
  const total = farm.resetar();
  await interaction.update({ embeds: [aviso(`✅ Metas semanais zeradas.\n**${total}** registros arquivados.`)], components: [] });
  await enviarLog(interaction.client, config.canalLogFarm, {
    embeds: [criarEmbed('🌸 ・ Metas semanais zeradas').addFields(
      { name: '👤 Responsável', value: `<@${interaction.user.id}>`, inline: true },
      { name: '🗂️ Registros arquivados', value: `\`${total}\``, inline: true },
    )],
  });
}

module.exports = {
  prefixo: 'farm',
  execute(interaction, acao, arg) {
    // Botões sem tipo (chats de farm já criados) valem como farm.
    const tipo = arg === 'venda' ? 'venda' : 'farm';
    if (acao === 'abrir') return abrirModal(interaction, tipo);
    if (acao === 'enviar') return enviar(interaction, tipo);
    return reset(interaction, arg);
  },
};
