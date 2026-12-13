const { SlashCommandBuilder } = require('discord.js');
const eventos = require('../database/eventoRepo');
const { exigir } = require('../utils/permissoes');
const { responder, adiar } = require('../utils/respostas');
const { publicar, canalId } = require('../utils/escalacao');

module.exports = {
  data: new SlashCommandBuilder()
    .setName('escalacao-agora')
    .setDescription('Cria uma escalação para uma ação marcada na hora')
    .addStringOption((o) => o.setName('nome_acao').setDescription('Nome da ação').setRequired(true).setMaxLength(80))
    .addIntegerOption((o) => o.setName('vagas').setDescription('Número de vagas').setRequired(true).setMinValue(1).setMaxValue(50))
    .addStringOption((o) => o.setName('horario').setDescription('Ex: 21:00').setRequired(true).setMaxLength(30))
    .addStringOption((o) => o.setName('observacao').setDescription('Armamento, ponto de encontro...').setMaxLength(500)),
  async execute(interaction) {
    if (!(await exigir(interaction, 'acoes_gerenciar'))) return;
    await adiar(interaction);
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
      await publicar(interaction.client, eventos.obter(id));
    } catch (erro) {
      eventos.remover(id);
      console.error('[escalação]', erro);
      return responder(interaction, '❌ Não consegui publicar no canal de escalação. Confira as permissões do bot.');
    }
    return responder(interaction, `✅ Escalação publicada em <#${canalId()}>.`);
  },
};
