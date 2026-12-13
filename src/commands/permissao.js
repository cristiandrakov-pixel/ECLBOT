// Define no próprio servidor quais cargos podem ou não podem cada ação.
const { PermissionFlagsBits, SlashCommandBuilder } = require('discord.js');
const repo = require('../database/permissaoRepo');
const { PERMISSOES, regras } = require('../utils/permissoes');
const { sincronizarCanais } = require('../utils/canais');
const { responder, adiar } = require('../utils/respostas');
const { criarEmbed } = require('../utils/texto');

const escolhas = Object.entries(PERMISSOES).map(([value, p]) => ({ value, name: p.nome }));

const comOpcoes = (nome, descricao) => (sub) =>
  sub.setName(nome).setDescription(descricao)
    .addStringOption((o) => o.setName('acao').setDescription('Ação').setRequired(true).addChoices(...escolhas))
    .addRoleOption((o) => o.setName('cargo').setDescription('Cargo').setRequired(true));

const mencoes = (ids) => ids.map((id) => `<@&${id}>`).join(' ') || '—';

function resumo(acao) {
  const { permitidos, bloqueados } = regras(acao);
  return `🩷 **Pode:** ${mencoes(permitidos)}\n🎀 **Não pode:** ${mencoes(bloqueados)}`;
}

module.exports = {
  data: new SlashCommandBuilder()
    .setName('permissao')
    .setDescription('Configura as permissões por cargo (administradores)')
    .setDefaultMemberPermissions(PermissionFlagsBits.Administrator)
    .addSubcommand(comOpcoes('permitir', 'Permite um cargo (só os permitidos poderão)'))
    .addSubcommand(comOpcoes('bloquear', 'Impede um cargo (vence a permissão)'))
    .addSubcommand(comOpcoes('remover', 'Remove a regra de um cargo'))
    .addSubcommand((s) => s.setName('listar').setDescription('Mostra as regras atuais')),
  async execute(interaction) {
    if (!interaction.memberPermissions.has(PermissionFlagsBits.Administrator)) {
      return responder(interaction, '⛔ Apenas administradores.');
    }
    const sub = interaction.options.getSubcommand();
    if (sub === 'listar') {
      const campos = Object.entries(PERMISSOES).map(([acao, p]) => ({ name: p.nome, value: resumo(acao).slice(0, 1024) }));
      return responder(interaction, { embeds: [criarEmbed('🌸 ・ Permissões do Bot').setDescription('Administradores têm acesso total.').addFields(campos)] });
    }

    await adiar(interaction);
    const acao = interaction.options.getString('acao');
    const cargo = interaction.options.getRole('cargo');
    if (sub === 'remover') {
      if (!repo.remover(acao, cargo.id)) return responder(interaction, 'Esse cargo não tinha regra nessa ação.');
    } else {
      repo.definir(acao, cargo.id, sub);
    }
    const falhas = await sincronizarCanais(interaction.guild, acao);
    const aviso = falhas ? `\n⚠️ ${falhas} canais não puderam ser atualizados.` : '';
    return responder(interaction, `✅ **${PERMISSOES[acao].nome}**\n${resumo(acao)}${aviso}`);
  },
};
