// Registro de farm, registro de vendas e confirmação do reset semanal.
const {
  AttachmentBuilder, EmbedBuilder, FileUploadBuilder, LabelBuilder, StringSelectMenuBuilder,
} = require('discord.js');
const config = require('../../config');
const farm = require('../../database/farmRepo');
const paineis = require('../../database/painelRepo');
const { campo, criarModal, valor } = require('../../utils/modal');
const { exigir } = require('../../utils/permissoes');
const { responder, adiar } = require('../../utils/respostas');
const { enviarLog } = require('../../utils/logs');
const { criarEmbed, aviso, limpar, numero, lerQuantidade } = require('../../utils/texto');
const { PRODUTOS, COMISSAO_VENDEDOR } = require('../../utils/produtos');

const PERCENTUAL = `${COMISSAO_VENDEDOR * 100}%`;
const dinheiro = (n) => `\`R$ ${numero(n)}\``;
const protocolo = (id) => `\`#${String(id).padStart(4, '0')}\``;

const campoImagem = () =>
  new LabelBuilder().setLabel('Imagem do comprovante').setFileUploadComponent(
    new FileUploadBuilder().setCustomId('imagem').setRequired(false).setMinValues(0).setMaxValues(1),
  );

async function abrirFarm(interaction) {
  if (!(await exigir(interaction, 'farm_registrar'))) return;
  await interaction.showModal(
    criarModal('farm:enviar:farm', '🌸 Registro de Farm',
      campo('item', 'Item entregue', { max: 60 }),
      campo('quantidade', 'Quantidade', { max: 20, exemplo: 'Ex: 1500' }),
      campoImagem(),
    ),
  );
}

/** modalidade: 'parceria' ou 'sem' (definida pelo botão do painel). */
async function abrirVenda(interaction, modalidade) {
  if (!(await exigir(interaction, 'farm_registrar'))) return;
  const produto = new LabelBuilder().setLabel('Produto').setStringSelectMenuComponent(
    new StringSelectMenuBuilder().setCustomId('produto').addOptions(
      Object.entries(PRODUTOS).map(([value, p]) => ({
        value, label: p.nome, emoji: p.emoji, description: `R$ ${numero(p[modalidade])} por unidade`,
      })),
    ),
  );
  await interaction.showModal(
    criarModal(`farm:enviar:${modalidade}`, `🎀 Venda ${modalidade === 'sem' ? 'sem' : 'com'} Parceria`,
      produto,
      campo('quantidade', 'Quantidade vendida', { max: 10, exemplo: 'Ex: 1000' }),
      campo('comprador', 'Nome do comprador ou da facção', { max: 60 }),
      campoImagem(),
    ),
  );
}

/** Retorna o anexo enviado (ou null); lança a mensagem de erro se for inválido. */
function lerImagem(interaction) {
  const imagem = interaction.fields.getUploadedFiles('imagem')?.first();
  if (!imagem) return { imagem: null };
  if (!imagem.contentType?.startsWith('image/')) return { erro: '❌ O comprovante precisa ser uma imagem.' };
  if (imagem.size > 10 * 1024 * 1024) return { erro: '❌ A imagem deve ter no máximo 10 MB.' };
  return { imagem };
}

/** Grava o log (reenviando a imagem, pois o link do modal expira) e responde ao autor. */
async function publicarComprovante(interaction, canalId, embed, imagem) {
  const registro = { embeds: [embed] };
  if (imagem) {
    const nome = `comprovante.${imagem.contentType.split('/')[1].replace(/[^a-z0-9]/gi, '')}`;
    registro.files = [new AttachmentBuilder(imagem.url, { name: nome })];
    registro.embeds = [EmbedBuilder.from(embed).setImage(`attachment://${nome}`)];
    embed.setImage(imagem.url);
  }
  const logado = await enviarLog(interaction.client, canalId, registro);
  if (!logado) embed.addFields({ name: '🎀 Atenção', value: 'O canal de logs está indisponível.' });
  return responder(interaction, { embeds: [embed] });
}

async function enviarFarm(interaction) {
  await adiar(interaction);
  const item = valor(interaction, 'item');
  const quantidade = lerQuantidade(valor(interaction, 'quantidade'));
  const { imagem, erro } = lerImagem(interaction);
  if (!item) return responder(interaction, '❌ Informe o item.');
  if (!quantidade) return responder(interaction, '❌ Quantidade inválida. Use um número inteiro positivo.');
  if (erro) return responder(interaction, erro);

  const userId = interaction.user.id;
  const id = farm.registrar({ userId, tipo: 'farm', item, quantidade });
  const embed = criarEmbed('🌸 ・ Comprovante de Farm')
    .setDescription(`**Protocolo:** ${protocolo(id)}\n**Membro:** <@${userId}>`)
    .setThumbnail(interaction.user.displayAvatarURL())
    .addFields(
      { name: '📦 Item', value: limpar(item), inline: true },
      { name: '🧮 Quantidade', value: `\`${numero(quantidade)}\``, inline: true },
      { name: '📈 Acumulado na semana', value: `\`${numero(farm.total(userId, 'farm'))}\``, inline: true },
    );
  return publicarComprovante(interaction, config.canalLogFarm, embed, imagem);
}

async function enviarVenda(interaction, modalidade) {
  await adiar(interaction);
  const produto = PRODUTOS[interaction.fields.getStringSelectValues('produto')[0]];
  const unidades = lerQuantidade(valor(interaction, 'quantidade'));
  const comprador = valor(interaction, 'comprador');
  const { imagem, erro } = lerImagem(interaction);
  if (!produto) return responder(interaction, '❌ Selecione o produto.');
  if (!unidades) return responder(interaction, '❌ Quantidade inválida. Use um número inteiro positivo.');
  if (!comprador) return responder(interaction, '❌ Informe o comprador ou a facção.');
  if (erro) return responder(interaction, erro);

  const userId = interaction.user.id;
  const preco = produto[modalidade];
  const total = preco * unidades;
  const comissao = Math.floor(total * COMISSAO_VENDEDOR);
  const comParceria = modalidade === 'parceria';
  const id = farm.registrar({
    userId, tipo: 'venda', item: produto.nome, quantidade: total,
    unidades, comissao, comprador, parceria: comParceria ? 1 : 0,
  });

  const embed = criarEmbed('🎀 ・ Comprovante de Venda')
    .setDescription(`**Protocolo:** ${protocolo(id)}\n**Vendedor:** <@${userId}>\n**Modalidade:** ${comParceria ? 'Com parceria' : 'Sem parceria'}`)
    .setThumbnail(interaction.user.displayAvatarURL())
    .addFields(
      { name: '📦 Produto', value: produto.nome, inline: true },
      { name: '🧮 Quantidade vendida', value: `\`${numero(unidades)}\``, inline: true },
      { name: '🏷️ Preço unitário', value: dinheiro(preco), inline: true },
      { name: '🤝 Comprador / Facção', value: limpar(comprador) },
      { name: '💰 Valor total', value: dinheiro(total), inline: true },
      { name: `🩷 Parte do vendedor (${PERCENTUAL})`, value: dinheiro(comissao), inline: true },
      { name: '🌸 Parte da facção', value: dinheiro(total - comissao), inline: true },
      { name: '📈 Sua semana', value: `Vendido: ${dinheiro(farm.total(userId, 'venda'))} ・ Sua parte: ${dinheiro(farm.comissao(userId))}` },
    );
  // Vendas têm canal próprio (/definir-vendas); sem ele, usam o log de farm.
  const canalId = paineis.obter('log_vendas')?.canal_id || config.canalLogFarm;
  return publicarComprovante(interaction, canalId, embed, imagem);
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
    const venda = arg === 'parceria' || arg === 'sem';
    if (acao === 'abrir') {
      if (venda) return abrirVenda(interaction, arg);
      if (arg === 'venda') return responder(interaction, '⚠️ Este painel é antigo. Peça à gerência para publicá-lo novamente.');
      // Botões sem tipo (chats de farm já criados) valem como farm.
      return abrirFarm(interaction);
    }
    if (acao === 'enviar') return venda ? enviarVenda(interaction, arg) : enviarFarm(interaction);
    return reset(interaction, arg);
  },
};
