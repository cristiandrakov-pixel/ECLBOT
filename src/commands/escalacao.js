const { SlashCommandBuilder } = require('discord.js');
const eventos = require('../database/eventoRepo');
const { exigir } = require('../utils/permissoes');
const { responder, adiar } = require('../utils/respostas');
const { publicar, canalId } = require('../utils/escalacao');
const { atualizarCalendario } = require('../utils/calendario');
const { hojeISO } = require('../utils/datas');

module.exports = {
  data: new SlashCommandBuilder().setName('escalacao').setDescription('Publica a escalação das ações marcadas para hoje'),
  async execute(interaction) {
    if (!(await exigir(interaction, 'acoes_gerenciar'))) return;
    await adiar(interaction);
    const hoje = hojeISO();
    const acoes = eventos.acoesDesde(hoje).filter((a) => a.data === hoje);
    if (!acoes.length) {
      return responder(interaction, 'Nenhuma ação marcada para hoje. Use `/escalacao-agora` para criar uma na hora.');
    }
    for (const acao of acoes) await publicar(interaction.client, acao);
    await atualizarCalendario(interaction.client);
    return responder(interaction, `✅ ${acoes.length} escalação(ões) de hoje publicada(s) em <#${canalId()}>.`);
  },
};
