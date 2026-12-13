// Registro de farm/venda e confirmação do reset semanal.
const { LabelBuilder, StringSelectMenuBuilder } = require('discord.js');
const config = require('../../config');
const farm = require('../../database/farmRepo');
const { campo, criarModal, valor } = require('../../utils/modal');
const { exigir } = require('../../utils/permissoes');
const { responder, adiar } = require('../../utils/respostas');
const { enviarLog } = require('../../utils/logs');
const { criarEmbed, aviso, limpar, numero, lerQuantidade } = require('../../utils/texto');

async function abrirModal(interaction) {
  if (!(await exigir(interaction, 'farm_registrar'))) return;
  const tipo = new LabelBuilder().setLabel('Tipo').setStringSelectMenuComponent(
    new StringSelectMenuBuilder().setCustomId('tipo').addOptions(
      { label: 'Farm', value: 'farm', emoji: '🌸', description: 'Entrega de itens para a facção' },
      { label: 'Venda', value: 'venda', emoji: '🎀', description: 'Valor obtido em vendas' },
    ),
  );
  await interaction.showModal(
    criarModal('farm:enviar', '🌸 Registro de Farm / Venda',
      tipo,
      campo('item', 'Item', { max: 60 }),
      campo('quantidade', 'Quantidade (farm) ou Valor (venda)', { max: 20, exemplo: 'Ex: 1500' }),
      campo('observacao', 'Link / Observação', { max: 500, obrigatorio: false, longo: true }),
    ),
  );
}

async function enviar(interaction) {
  await adiar(interaction);
  const tipo = interaction.fields.getStringSelectValues('tipo')[0];
  const item = valor(interaction, 'item');
  const quantidade = lerQuantidade(valor(interaction, 'quantidade'));
  const observacao = valor(interaction, 'observacao') || null;
  if (!item) return responder(interaction, '❌ Informe o item.');
  if (!quantidade) return responder(interaction, '❌ Quantidade inválida. Use um número inteiro positivo.');

  const userId = interaction.user.id;
  const { lastInsertRowid } = farm.registrar({ userId, tipo, item, quantidade, observacao });

  const prefixo = tipo === 'venda' ? 'R$ ' : '';
  const embed = criarEmbed(tipo === 'farm' ? '🌸 ・ Comprovante de Farm' : '🎀 ・ Comprovante de Venda')
    .setDescription(`**Protocolo:** \`#${String(lastInsertRowid).padStart(4, '0')}\`\n**Membro:** <@${userId}>`)
    .setThumbnail(interaction.user.displayAvatarURL())
    .addFields(
      { name: '📦 Item', value: limpar(item), inline: true },
      { name: tipo === 'farm' ? '🧮 Quantidade' : '🩷 Valor', value: `\`${prefixo}${numero(quantidade)}\``, inline: true },
      { name: '📈 Acumulado na semana', value: `\`${prefixo}${numero(farm.total(userId, tipo))}\``, inline: true },
    );
  // Sem escape de markdown aqui para o link de comprovante continuar clicável.
  if (observacao) embed.addFields({ name: '🔗 Link / Observação', value: observacao });

  const logado = await enviarLog(interaction.client, config.canalLogFarm, { embeds: [embed] });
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
    if (acao === 'abrir') return abrirModal(interaction);
    if (acao === 'enviar') return enviar(interaction);
    return reset(interaction, arg);
  },
};
