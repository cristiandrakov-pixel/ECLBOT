// Fluxo de setagem: painel → modal → aprovação da gerência.
const {
  ActionRowBuilder, ButtonBuilder, ButtonStyle, EmbedBuilder,
  LabelBuilder, StringSelectMenuBuilder, UserSelectMenuBuilder,
} = require('discord.js');
const config = require('../../config');
const setagens = require('../../database/setagemRepo');
const { campo, criarModal, valor } = require('../../utils/modal');
const { exigir, cargosDe } = require('../../utils/permissoes');
const { garantirCanalFarm } = require('../../utils/canais');
const { responder, adiar } = require('../../utils/respostas');
const { enviarLog } = require('../../utils/logs');
const { limpar, criarEmbed, comoEmbed, ROSA } = require('../../utils/texto');

function recrutadores(guild) {
  const membros = cargosDe('recrutador').flatMap((id) => [...(guild.roles.cache.get(id)?.members.values() ?? [])]);
  return [...new Map(membros.filter((m) => !m.user.bot).map((m) => [m.id, m])).values()]
    .sort((a, b) => a.displayName.localeCompare(b.displayName, 'pt-BR'));
}

/** Menus aceitam 25 opções: até 50 nomes usa dois menus; acima disso, busca de usuários. */
function camposRecrutador(lista) {
  if (lista.length > 50) {
    return [new LabelBuilder().setLabel('Quem recrutou')
      .setUserSelectMenuComponent(new UserSelectMenuBuilder().setCustomId('recrutador'))];
  }
  const partes = [lista.slice(0, 25), lista.slice(25)].filter((parte) => parte.length);
  return partes.map((parte, i) => {
    const menu = new StringSelectMenuBuilder()
      .setCustomId(`recrutador${i || ''}`)
      .setPlaceholder('Selecione o recrutador')
      .addOptions(parte.map((m) => ({
        label: m.displayName.slice(0, 100), value: m.id, description: `@${m.user.username}`.slice(0, 100),
      })));
    if (partes.length > 1) menu.setRequired(false).setMinValues(0);
    return new LabelBuilder().setLabel(i ? 'Quem recrutou (mais nomes)' : 'Quem recrutou').setStringSelectMenuComponent(menu);
  });
}

function abrirModal(interaction) {
  const lista = recrutadores(interaction.guild);
  if (!lista.length) return responder(interaction, '❌ Nenhum recrutador disponível no momento. Avise a gerência.');
  return interaction.showModal(
    criarModal('setagem:enviar', '🌸 Ficha de Setagem',
      campo('nome', 'Nome do Player', { max: 40, exemplo: 'Nome e sobrenome no RP' }),
      campo('passaporte', 'ID (passaporte na cidade)', { max: 10, exemplo: 'Ex: 1234' }),
      campo('telefone', 'Número (formato 000-000)', { max: 7, exemplo: '000-000' }),
      ...camposRecrutador(lista),
    ),
  );
}

/** Aceita "000-000" ou 6 dígitos; retorna no formato 000-000, ou null. */
function formatarNumero(texto) {
  const m = texto.match(/^(\d{3})-?(\d{3})$/);
  return m ? `${m[1]}-${m[2]}` : null;
}

const protocolo = (id) => `\`#${String(id).padStart(4, '0')}\``;

async function enviar(interaction) {
  await adiar(interaction);
  const dados = {
    userId: interaction.user.id,
    nome: valor(interaction, 'nome'),
    passaporte: valor(interaction, 'passaporte'),
    telefone: formatarNumero(valor(interaction, 'telefone')),
  };
  const escolhidos = ['recrutador', 'recrutador1'].flatMap((id) => interaction.fields.fields.get(id)?.values ?? []);
  if (!dados.telefone) return responder(interaction, '❌ Número inválido. Use o formato **000-000**.');
  if (!dados.nome) return responder(interaction, '❌ Informe o nome do player.');
  if (escolhidos.length !== 1) return responder(interaction, '❌ Selecione **um** recrutador.');
  const recrutador = recrutadores(interaction.guild).find((m) => m.id === escolhidos[0]);
  if (!recrutador) return responder(interaction, '❌ A pessoa escolhida não tem o cargo de recrutador.');
  dados.recrutador = `<@${recrutador.id}> ・ ${limpar(recrutador.displayName)}`;
  if (!/^\d+$/.test(dados.passaporte)) return responder(interaction, '❌ O ID deve conter apenas números.');

  const id = setagens.criar(dados);
  if (!id) return responder(interaction, '⏳ Você já tem uma solicitação em análise.');

  const dono = setagens.donoDoPassaporte(dados.passaporte, dados.userId);
  const embed = criarEmbed('📋 ・ Solicitação de Setagem')
    .setDescription(`**Protocolo:** ${protocolo(id)}\n**Status:** 🌸 Aguardando análise da gerência`)
    .setThumbnail(interaction.user.displayAvatarURL())
    .addFields(
      { name: '🎀 Solicitante', value: `<@${dados.userId}>`, inline: true },
      { name: '🎀 Enviado', value: `<t:${Math.floor(Date.now() / 1000)}:R>`, inline: true },
      { name: '\u200b', value: '**Dados do personagem**' },
      { name: '👤 Nome do Player', value: limpar(dados.nome), inline: true },
      { name: '🪪 ID', value: `\`${dados.passaporte}\``, inline: true },
      { name: '📱 Número', value: `\`${dados.telefone}\``, inline: true },
      { name: '🤝 Quem recrutou', value: dados.recrutador },
    );
  if (dono) embed.addFields({ name: '🎀 Atenção', value: `Este ID já está cadastrado para <@${dono}>.` });

  const botoes = new ActionRowBuilder().addComponents(
    new ButtonBuilder().setCustomId(`setagem:aprovar:${id}`).setLabel('Aprovar').setEmoji('🩷').setStyle(ButtonStyle.Secondary),
    new ButtonBuilder().setCustomId(`setagem:recusar:${id}`).setLabel('Recusar').setEmoji('🎀').setStyle(ButtonStyle.Secondary),
  );

  if (!(await enviarLog(interaction.client, config.canalAprovacao, { embeds: [embed], components: [botoes] }))) {
    setagens.remover(id);
    return responder(interaction, '❌ Não consegui enviar para aprovação. Avise a gerência.');
  }
  return responder(interaction, `✅ Sua ficha foi enviada para a gerência.\n\n**Protocolo:** ${protocolo(id)}\nAguarde a análise.`);
}

/** "[M] Nome | ID", encurtando o nome para caber nos 32 caracteres do Discord. */
function apelido(nome, id) {
  const sufixo = ` | ${id}`;
  return `[M] ${nome}`.slice(0, 32 - sufixo.length).trimEnd() + sufixo;
}

/** Atualiza o card de aprovação com o resultado e remove os botões. */
async function concluir(interaction, id, status, detalhe) {
  const embed = EmbedBuilder.from(interaction.message.embeds[0])
    .setColor(ROSA)
    .setDescription(`**Protocolo:** ${protocolo(id)}\n**Status:** ${status}`)
    .addFields({ name: '📌 Parecer da gerência', value: detalhe });
  await interaction.editReply({ embeds: [embed], components: [] });
  await enviarLog(interaction.client, config.canalLogSetagem, { embeds: [embed] });
}

async function decidir(interaction, aprovado, id) {
  if (!(await exigir(interaction, 'setagem_aprovar'))) return;
  await interaction.deferUpdate();
  if (!setagens.reivindicar(id)) return responder(interaction, 'Essa solicitação já foi tratada.');

  const pedido = setagens.obter(id);
  try {
    if (!aprovado) {
      setagens.definirStatus(id, 'recusada');
      await concluir(interaction, id, '🎀 Recusada', `Recusada por <@${interaction.user.id}>.`);
      const usuario = await interaction.client.users.fetch(pedido.user_id).catch(() => null);
      await usuario?.send(comoEmbed('❌ Sua solicitação de setagem foi recusada. Procure a gerência para mais informações.')).catch(() => {});
      return;
    }

    const membro = await interaction.guild.members.fetch(pedido.user_id).catch(() => null);
    if (!membro) {
      setagens.definirStatus(id, 'recusada');
      return await concluir(interaction, id, '🎀 Encerrada', 'O solicitante não está mais no servidor.');
    }

    // O cargo é obrigatório; se falhar, a solicitação volta a ficar pendente.
    await membro.roles.add(config.cargoMembro, `Setagem aprovada por ${interaction.user.tag}`);
    setagens.aprovar(pedido, interaction.user.id);

    let aviso = '';
    await membro.setNickname(apelido(pedido.nome, pedido.passaporte)).catch(() => {
      aviso = '\n🎀 Sem permissão para alterar o apelido (dono do servidor ou cargo acima do bot).';
    });
    try {
      const canal = await garantirCanalFarm(interaction.guild, membro.id, pedido.nome, pedido.passaporte);
      aviso += `\n**Chat de farm:** <#${canal.id}>`;
    } catch (erro) {
      console.error('[canal farm]', erro);
      aviso += '\n🎀 Chat de farm não criado. Confira a categoria (limite de 50 canais) e use /canal-farm.';
    }
    await concluir(interaction, id, '🩷 Aprovada', `Aprovada por <@${interaction.user.id}>.${aviso}`);
  } catch (erro) {
    if (setagens.obter(id).status === 'processando') setagens.definirStatus(id, 'pendente');
    console.error('[setagem]', erro);
    await responder(interaction, '❌ Falha. Verifique se o cargo do bot está acima do cargo de Membro e se ele tem "Gerenciar Cargos".');
  }
}

module.exports = {
  prefixo: 'setagem',
  execute(interaction, acao, arg) {
    if (acao === 'abrir') return abrirModal(interaction);
    if (acao === 'enviar') return enviar(interaction);
    return decidir(interaction, acao === 'aprovar', Number(arg));
  },
};
