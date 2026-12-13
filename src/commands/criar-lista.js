const { SlashCommandBuilder } = require('discord.js');
const eventos = require('../database/eventoRepo');
const { exigir } = require('../utils/permissoes');
const { montarEvento } = require('../utils/eventoView');

module.exports = {
  data: new SlashCommandBuilder()
    .setName('criar-lista')
    .setDescription('Cria uma lista rápida para a ação do dia')
    .addStringOption((o) => o.setName('nome_acao').setDescription('Nome da ação').setRequired(true).setMaxLength(80))
    .addIntegerOption((o) => o.setName('vagas').setDescription('Número de vagas').setRequired(true).setMinValue(1).setMaxValue(50))
    .addStringOption((o) => o.setName('horario').setDescription('Ex: 21:00').setRequired(true).setMaxLength(30))
    .addStringOption((o) => o.setName('observacao').setDescription('Armamento, ponto de encontro...').setMaxLength(500)),
  async execute(interaction) {
    if (!(await exigir(interaction, 'acoes_gerenciar'))) return;
    const id = eventos.criar({
      tipo: 'lista',
      nome: interaction.options.getString('nome_acao'),
      data: null,
      horario: interaction.options.getString('horario'),
      vagas: interaction.options.getInteger('vagas'),
      observacao: interaction.options.getString('observacao'),
      criadorId: interaction.user.id,
    });
    try {
      const resposta = await interaction.reply({ ...montarEvento(eventos.obter(id)), withResponse: true });
      eventos.definirMensagem(id, interaction.channelId, resposta.resource.message.id);
    } catch (erro) {
      eventos.remover(id);
      throw erro;
    }
  },
};
