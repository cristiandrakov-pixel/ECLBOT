// Publica os painéis fixos no canal atual.
const {
  ActionRowBuilder, ButtonBuilder, ButtonStyle,
  SlashCommandBuilder, StringSelectMenuBuilder,
} = require('discord.js');
const paineis = require('../database/painelRepo');
const { exigir } = require('../utils/permissoes');
const { responder, adiar } = require('../utils/respostas');
const { montarCalendario } = require('../utils/calendario');
const { criarEmbed } = require('../utils/texto');
const { CATEGORIAS } = require('../utils/categorias');

const capa = (guild, titulo, descricao) =>
  criarEmbed(titulo).setDescription(descricao).setThumbnail(guild.iconURL());

const painelBotao = (guild, titulo, descricao, id, rotulo) => ({
  embeds: [capa(guild, titulo, descricao)],
  components: [new ActionRowBuilder().addComponents(
    new ButtonBuilder().setCustomId(id).setLabel(rotulo).setEmoji('🌸').setStyle(ButtonStyle.Secondary),
  )],
});

const PAINEIS = {
  setagem: (guild) => painelBotao(guild, '🌸 ・ Central de Setagem',
    'Bem-vindo(a)! Faça seu registro para ingressar oficialmente na facção.\n\n'
    + '### Informações necessárias\n- **Nome do Player**\n- **ID** do personagem\n- **Número** no formato `000-000`\n- **Quem recrutou você** \n\n'
    + '### Como funciona\n1. Clique no botão abaixo\n2. Preencha a ficha\n3. Aguarde a análise da gerência\n\n'
    + '-# Após a aprovação você recebe o cargo, o apelido e o seu chat de farm.',
    'setagem:abrir', 'Solicitar Setagem'),
  farm: (guild) => painelBotao(guild, '🎀 ・ Central de Farm e Vendas',
    'Registre suas entregas para contabilizar sua meta semanal.\n\n'
    + '### Tipos de registro\n- 🌸 **Farm:** itens entregues à facção\n- 🎀 **Venda:** valor obtido em vendas\n\n'
    + '### Consultas\n- `/meta` mostra o seu total\n- `/ranking` mostra o top 10\n\n'
    + '-# Registros falsos podem resultar em advertência.',
    'farm:abrir', 'Registrar Farm / Venda'),
  tickets: (guild) => ({
    embeds: [capa(guild, '🩷 ・ Central de Atendimento',
      'Precisa falar com a equipe? Abra um atendimento privado.\n\n### Categorias\n'
      + `${Object.values(CATEGORIAS).map((c) => `- ${c.emoji} **${c.nome}**`).join('\n')}\n\n`
      + '-# O canal é visível apenas para você e a equipe responsável.')],
    components: [new ActionRowBuilder().addComponents(
      new StringSelectMenuBuilder()
        .setCustomId('ticket:abrir')
        .setPlaceholder('Selecione a categoria')
        .addOptions(Object.entries(CATEGORIAS).map(([value, c]) => ({ value, label: c.nome, emoji: c.emoji }))),
    )],
  }),
  calendario: () => montarCalendario(),
};

module.exports = {
  data: new SlashCommandBuilder()
    .setName('painel')
    .setDescription('Publica um painel fixo neste canal')
    .addStringOption((o) => o.setName('tipo').setDescription('Qual painel').setRequired(true).addChoices(
      { name: 'Setagem', value: 'setagem' },
      { name: 'Farm / Venda', value: 'farm' },
      { name: 'Tickets', value: 'tickets' },
      { name: 'Calendário de ações', value: 'calendario' },
    )),
  async execute(interaction) {
    if (!(await exigir(interaction, 'paineis'))) return;
    await adiar(interaction);
    const tipo = interaction.options.getString('tipo');
    const mensagem = await interaction.channel.send(PAINEIS[tipo](interaction.guild));

    // Só o calendário é editado depois; mantém uma única cópia ativa.
    if (tipo === 'calendario') {
      const antigo = paineis.obter(tipo);
      if (antigo) {
        const canal = await interaction.client.channels.fetch(antigo.canal_id).catch(() => null);
        await canal?.messages.delete(antigo.mensagem_id).catch(() => {});
      }
      paineis.salvar(tipo, mensagem.channelId, mensagem.id);
    }
    await responder(interaction, '✅ Painel publicado.');
  },
};
