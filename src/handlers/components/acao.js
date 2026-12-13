// Ações do calendário: agendar, participar, sair e cancelar.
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
const { limpar, criarEmbed } = require('../../utils/texto');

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
  try {
    const canal = await interaction.client.channels.fetch(config.canalAcoes);
    const mensagem = await canal.send(montarEvento(eventos.obter(id)));
    eventos.definirMensagem(id, canal.id, mensagem.id);
  } catch (erro) {
    eventos.remover(id);
    console.error('[ação]', erro);
    return responder(interaction, '❌ Não consegui publicar no canal de ações.');
  }

  await atualizarCalendario(interaction.client);
  await enviarLog(interaction.client, config.canalLogAcoes, {
    embeds: [fichaAcao('🌸 ・ Ação agendada', eventos.obter(id), interaction.user.id)],
  });
  return responder(interaction, `✅ **${limpar(nome)}** agendada para ${curta(data.iso)} às ${horario}.\nPublicada em <#${config.canalAcoes}> e no calendário.`);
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
    if (resultado === 'repetido') return responder(interaction, 'Você já está na lista.');
    if (resultado === 'lotado') return responder(interaction, '🚫 Vagas esgotadas.');
  } else if (!eventos.sair(evento, interaction.user.id).saiu) {
    return responder(interaction, 'Você não está na lista.');
  }
  await interaction.update(montarEvento(evento));
}

module.exports = {
  prefixo: 'acao',
  execute(interaction, acao, arg) {
    if (acao === 'agendar') return agendar(interaction);
    if (acao === 'criar') return criar(interaction);
    return clicar(interaction, acao, Number(arg));
  },
};
