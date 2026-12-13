// Ações do calendário: agendar, participar, sair e cancelar.
const { ActionRowBuilder, StringSelectMenuBuilder } = require('discord.js');
const config = require('../../config');
const eventos = require('../../database/eventoRepo');
const { campo, criarModal, valor } = require('../../utils/modal');
const { exigir } = require('../../utils/permissoes');
const { responder, adiar } = require('../../utils/respostas');
const { enviarLog } = require('../../utils/logs');
const { barrarAdvertido } = require('../../utils/advertencia');
const { montarEvento } = require('../../utils/eventoView');
const { atualizarCalendario } = require('../../utils/calendario');
const { lerData, lerHorario, curta, hojeISO } = require('../../utils/datas');
const { limpar, criarEmbed, aviso } = require('../../utils/texto');

const fichaAcao = (titulo, evento, responsavel) =>
  criarEmbed(titulo).addFields(
    { name: 'Ação', value: limpar(evento.nome), inline: true },
    { name: 'Data e hora', value: `\`${curta(evento.data)} ${evento.horario}\``, inline: true },
    { name: 'Vagas', value: `\`${evento.vagas}\``, inline: true },
    { name: 'Responsável', value: `<@${responsavel}>` },
  );

async function agendar(interaction) {
  if (!(await exigir(interaction, 'acoes_gerenciar'))) return;
  await interaction.showModal(
    // Data e dia dividem um campo: o Discord limita o modal a 5 campos.
    criarModal('acao:criar', '🌸 Agendar Nova Ação',
      campo('nome', 'Nome da Ação', { max: 80, exemplo: 'Banco Central' }),
      campo('data', 'Data (DD/MM) e dia da semana', { max: 25, exemplo: '15/12 terça (o dia é opcional)' }),
      campo('horario', 'Horário (HH:MM)', { max: 5, exemplo: '21:00' }),
      campo('vagas', 'Limite de vagas (1 a 50)', { max: 2 }),
      campo('observacao', 'Observação / Armamento', { max: 500, obrigatorio: false, longo: true }),
    ),
  );
}

async function criar(interaction) {
  if (!(await exigir(interaction, 'acoes_gerenciar'))) return;
  await adiar(interaction);

  const nome = valor(interaction, 'nome');
  const data = lerData(valor(interaction, 'data'));
  const horario = lerHorario(valor(interaction, 'horario'));
  const vagas = Number(valor(interaction, 'vagas'));
  if (!nome) return responder(interaction, '❌ Informe o nome.');
  if (data.erro) return responder(interaction, `❌ ${data.erro}`);
  if (!horario) return responder(interaction, '❌ Horário inválido. Use HH:MM.');
  if (!Number.isInteger(vagas) || vagas < 1 || vagas > 50) return responder(interaction, '❌ Vagas: de 1 a 50.');

  const id = eventos.criar({
    tipo: 'acao', nome, data: data.iso, horario, vagas,
    observacao: valor(interaction, 'observacao') || null, criadorId: interaction.user.id,
  });
  await atualizarCalendario(interaction.client);
  await enviarLog(interaction.client, config.canalLogAcoes, {
    embeds: [fichaAcao('🌸 ・ Ação agendada', eventos.obter(id), interaction.user.id)],
  });
  return responder(interaction, `✅ **${limpar(nome)}** agendada para ${curta(data.iso)} às ${horario}.\nJá está no calendário. No dia, use \`/escalacao\`.`);
}

/** Menu do painel para cancelar ações, mesmo antes de a escalação ser publicada. */
async function listarCancelaveis(interaction) {
  if (!(await exigir(interaction, 'acoes_gerenciar'))) return;
  const acoes = eventos.acoesDesde(hojeISO()).slice(0, 25);
  if (!acoes.length) return responder(interaction, 'Não há ações para cancelar.');
  await responder(interaction, {
    content: 'Selecione a ação que deseja cancelar.',
    components: [new ActionRowBuilder().addComponents(
      new StringSelectMenuBuilder().setCustomId('acao:cancelarsel').setPlaceholder('Escolha a ação').addOptions(
        acoes.map((a) => ({ label: a.nome.slice(0, 100), value: String(a.id), description: `${curta(a.data)} às ${a.horario}`, emoji: '🎀' })),
      ),
    )],
  });
}

async function cancelarSelecionada(interaction) {
  if (!(await exigir(interaction, 'acoes_gerenciar'))) return;
  await interaction.deferUpdate();
  const evento = eventos.obter(Number(interaction.values[0]));
  if (!evento || evento.status !== 'aberto') return responder(interaction, 'Essa ação não está mais ativa.');

  eventos.definirStatus(evento.id, 'cancelado');
  if (evento.mensagem_id) {
    const canal = await interaction.client.channels.fetch(evento.canal_id).catch(() => null);
    await canal?.messages.edit(evento.mensagem_id, montarEvento(eventos.obter(evento.id))).catch(() => {});
  }
  await atualizarCalendario(interaction.client);
  await enviarLog(interaction.client, config.canalLogAcoes, {
    embeds: [fichaAcao('🎀 ・ Ação cancelada', evento, interaction.user.id)],
  });
  await interaction.editReply({ embeds: [aviso(`✅ **${limpar(evento.nome)}** foi cancelada.`)], components: [] });
}

async function clicar(interaction, acao, id) {
  if (acao === 'cancelar' && !(await exigir(interaction, 'acoes_gerenciar'))) return;
  if (acao === 'entrar' && !(await exigir(interaction, 'acoes_participar'))) return;
  if (acao === 'entrar' && (await barrarAdvertido(interaction))) return;

  const evento = eventos.obter(id);
  if (!evento || evento.status !== 'aberto') return responder(interaction, 'Essa ação não está mais ativa.');

  if (acao === 'cancelar') {
    eventos.definirStatus(id, 'cancelado');
    await interaction.update(montarEvento(eventos.obter(id)));
    await atualizarCalendario(interaction.client);
    await enviarLog(interaction.client, config.canalLogAcoes, {
      embeds: [fichaAcao('🎀 ・ Ação cancelada', evento, interaction.user.id)],
    });
    return;
  }

  if (evento.data < hojeISO()) return responder(interaction, 'Essa ação já passou.');

  if (acao === 'entrar') {
    const resultado = eventos.inscrever(evento, interaction.user.id);
    if (resultado === 'repetido') return responder(interaction, 'Você já está na escalação.');
    if (resultado === 'lotado') return responder(interaction, '🚫 Vagas esgotadas.');
  } else if (!eventos.sair(evento, interaction.user.id).saiu) {
    return responder(interaction, 'Você não está na escalação.');
  }
  await interaction.update(montarEvento(evento));
}

module.exports = {
  prefixo: 'acao',
  execute(interaction, acao, arg) {
    if (acao === 'agendar') return agendar(interaction);
    if (acao === 'criar') return criar(interaction);
    if (acao === 'listarcancelar') return listarCancelaveis(interaction);
    if (acao === 'cancelarsel') return cancelarSelecionada(interaction);
    return clicar(interaction, acao, Number(arg));
  },
};
