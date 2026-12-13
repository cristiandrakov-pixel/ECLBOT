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
    + '### Informações necessárias\n- **Nome do Player**\n- **ID** do personagem\n- **Número** no formato `000-000`\n- **Quem recrutou** você\n\n'
    + '### Como funciona\n1. Clique no botão abaixo\n2. Preencha a ficha\n3. Aguarde a análise da gerência\n\n'
    + '-# Após a aprovação você recebe o cargo, o apelido e o seu chat de farm.',
    'setagem:abrir', 'Solicitar Setagem'),
  farm: (guild) => painelBotao(guild, '🌸 ・ Central de Farm',
    'Registre suas entregas para contabilizar sua meta semanal.\n\n'
    + '### Como registrar\n1. Clique no botão\n2. Informe o item e a quantidade\n3. Anexe a imagem do comprovante\n\n'
    + '-# Consulte seu total com `/meta` e o top 10 com `/ranking`.',
    'farm:abrir:farm', 'Registrar Farm'),
  vendas: (guild) => {
    const painel = painelBotao(guild, '🎀 ・ Central de Vendas',
      'Calcule o valor com desconto de parceria e registre suas vendas.\n\n'
      + '### Ferramentas\n- **Registrar Venda:** contabiliza o valor recebido\n- **Calculadora:** total com o desconto da parceria\n\n'
      + '-# Veja os descontos com `/parceria listar`.',
      'farm:abrir:venda', 'Registrar Venda');
    painel.components[0].addComponents(
      new ButtonBuilder().setCustomId('calc:abrir').setLabel('Calculadora').setEmoji('🎀').setStyle(ButtonStyle.Secondary),
    );
    return painel;
  },
  embed: (guild) => painelBotao(guild, '🩷 ・ Gerador de Embed',
    'Crie comunicados no padrão visual da facção.\n\nEscolha o canal, escreva o título e o texto e, se quiser, anexe uma imagem.',
    'embed:abrir', 'Criar Embed'),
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
      { name: 'Farm', value: 'farm' },
      { name: 'Vendas e calculadora', value: 'vendas' },
      { name: 'Gerador de Embed', value: 'embed' },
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
