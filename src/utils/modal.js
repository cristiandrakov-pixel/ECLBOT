// Atalhos para montar modals (máximo de 5 campos por modal no Discord).
const { LabelBuilder, ModalBuilder, TextInputBuilder, TextInputStyle } = require('discord.js');

function campo(id, rotulo, { max = 100, obrigatorio = true, longo = false, exemplo } = {}) {
  const entrada = new TextInputBuilder()
    .setCustomId(id)
    .setStyle(longo ? TextInputStyle.Paragraph : TextInputStyle.Short)
    .setRequired(obrigatorio)
    .setMaxLength(max);
  if (exemplo) entrada.setPlaceholder(exemplo);
  return new LabelBuilder().setLabel(rotulo).setTextInputComponent(entrada);
}

const criarModal = (id, titulo, ...campos) =>
  new ModalBuilder().setCustomId(id).setTitle(titulo).addLabelComponents(...campos);

const valor = (interaction, id) => interaction.fields.getTextInputValue(id).trim();

module.exports = { campo, criarModal, valor };
