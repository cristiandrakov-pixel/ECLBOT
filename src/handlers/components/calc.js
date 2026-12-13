// Calculadora de vendas com desconto de parceria.
const { LabelBuilder, StringSelectMenuBuilder } = require('discord.js');
const farm = require('../../database/farmRepo');
const { campo, criarModal, valor } = require('../../utils/modal');
const { exigir } = require('../../utils/permissoes');
const { responder } = require('../../utils/respostas');
const { criarEmbed, limpar, numero, lerQuantidade } = require('../../utils/texto');

async function abrir(interaction) {
  if (!(await exigir(interaction, 'farm_registrar'))) return;
  const parcerias = farm.parcerias();
  const menu = parcerias.length && new LabelBuilder().setLabel('Parceria (opcional)').setStringSelectMenuComponent(
    new StringSelectMenuBuilder().setCustomId('parceria').setRequired(false).setMinValues(0)
      .addOptions(parcerias.map((p) => ({ label: p.nome, value: p.nome, description: `${p.desconto}% de desconto`, emoji: '🎀' }))),
  );
  await interaction.showModal(
    criarModal('calc:calcular', '🌸 Calculadora de Vendas',
      campo('unitario', 'Valor unitário', { max: 15, exemplo: 'Ex: 2500' }),
      campo('quantidade', 'Quantidade', { max: 10, exemplo: 'Ex: 10' }),
      ...(menu ? [menu] : []),
      campo('manual', 'Desconto manual em % (sem parceria)', { max: 3, obrigatorio: false }),
    ),
  );
}

async function calcular(interaction) {
  const unitario = lerQuantidade(valor(interaction, 'unitario'));
  const quantidade = lerQuantidade(valor(interaction, 'quantidade'));
  if (!unitario || !quantidade) return responder(interaction, '❌ Use números inteiros positivos.');

  const escolhida = interaction.fields.fields.get('parceria')?.values[0];
  const manual = valor(interaction, 'manual').replace('%', '');
  if (escolhida && manual) return responder(interaction, '❌ Escolha a parceria **ou** digite o desconto, não os dois.');

  const parceria = farm.parcerias().find((p) => p.nome === escolhida);
  if (escolhida && !parceria) return responder(interaction, '❌ Essa parceria não existe mais.');
  const percentual = parceria?.desconto ?? Number(manual || 0);
  if (!Number.isInteger(percentual) || percentual < 0 || percentual > 100) {
    return responder(interaction, '❌ O desconto deve ser de 0 a 100.');
  }

  const subtotal = unitario * quantidade;
  const desconto = Math.round((subtotal * percentual) / 100);
  const dinheiro = (n) => `\`R$ ${numero(n)}\``;
  return responder(interaction, {
    embeds: [criarEmbed('🌸 ・ Orçamento de Venda')
      .setDescription(`**Parceria:** ${parceria ? limpar(parceria.nome) : 'Sem parceria'}`)
      .addFields(
        { name: 'Valor unitário', value: dinheiro(unitario), inline: true },
        { name: 'Quantidade', value: `\`${numero(quantidade)}\``, inline: true },
        { name: 'Subtotal', value: dinheiro(subtotal), inline: true },
        { name: `Desconto (${percentual}%)`, value: dinheiro(desconto), inline: true },
        { name: '🩷 Total a cobrar', value: dinheiro(subtotal - desconto), inline: true },
      )],
  });
}

module.exports = {
  prefixo: 'calc',
  execute: (interaction, acao) => (acao === 'abrir' ? abrir(interaction) : calcular(interaction)),
};
