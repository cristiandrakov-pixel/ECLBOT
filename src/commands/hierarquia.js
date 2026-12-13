// Vincula cargos às posições da hierarquia (só é preciso se o nome do cargo for diferente).
const { SlashCommandBuilder } = require('discord.js');
const { exigir } = require('../utils/permissoes');
const { responder, adiar } = require('../utils/respostas');
const { POSICOES, cargoDe, vincular, atualizarHierarquia } = require('../utils/hierarquia');

const posicao = (o) => o.setName('posicao').setDescription('Posição na hierarquia').setRequired(true)
  .addChoices(...POSICOES.map((p, i) => ({ name: `${i + 1}. ${p.nome}`, value: p.chave })));

module.exports = {
  data: new SlashCommandBuilder()
    .setName('hierarquia')
    .setDescription('Configura os cargos da hierarquia')
    .addSubcommand((s) => s.setName('vincular').setDescription('Liga um cargo a uma posição').addStringOption(posicao)
      .addRoleOption((o) => o.setName('cargo').setDescription('Cargo').setRequired(true)))
    .addSubcommand((s) => s.setName('desvincular').setDescription('Volta a procurar o cargo pelo nome').addStringOption(posicao))
    .addSubcommand((s) => s.setName('listar').setDescription('Mostra o cargo de cada posição')),
  async execute(interaction) {
    if (!(await exigir(interaction, 'paineis'))) return;
    await adiar(interaction);
    const sub = interaction.options.getSubcommand();
    if (sub === 'listar') {
      const linhas = POSICOES.map((p, i) => {
        const cargo = cargoDe(interaction.guild, p);
        return `\`${String(i + 1).padStart(2, '0')}\` ${p.emoji} ${p.nome} → ${cargo ? `<@&${cargo.id}>` : '**não vinculado**'}`;
      });
      return responder(interaction, linhas.join('\n'));
    }

    const chave = interaction.options.getString('posicao');
    const cargo = sub === 'vincular' ? interaction.options.getRole('cargo') : null;
    if (cargo?.id === interaction.guildId) return responder(interaction, '❌ O @everyone não pode ser usado.');
    vincular(chave, cargo?.id);
    await atualizarHierarquia(interaction.client);
    return responder(interaction, cargo ? `✅ Posição vinculada a <@&${cargo.id}>.` : '✅ Vínculo removido.');
  },
};
