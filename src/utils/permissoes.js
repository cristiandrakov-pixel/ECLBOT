// Permissões por cargo, configuráveis com /permissao.
const { PermissionFlagsBits } = require('discord.js');
const config = require('../config');
const repo = require('../database/permissaoRepo');
const { responder } = require('./respostas');

// "padrao" define quem pode enquanto nenhum cargo for permitido via comando.
const PERMISSOES = {
  setagem_aprovar: { nome: 'Aprovar/recusar setagem', padrao: 'gerente' },
  paineis: { nome: 'Publicar painéis', padrao: 'gerente' },
  farm_registrar: { nome: 'Registrar farm, ranking e meta', padrao: 'membro' },
  farm_gerenciar: { nome: 'Gerenciar farm e ver chats de farm', padrao: 'gerente' },
  tickets_atender: { nome: 'Atender tickets', padrao: 'gerente' },
  acoes_gerenciar: { nome: 'Gerenciar ações e listas', padrao: 'gerente' },
  acoes_participar: { nome: 'Participar de ações e listas', padrao: 'membro' },
  advertir: { nome: 'Aplicar advertências', padrao: 'gerente' },
  embeds: { nome: 'Gerar embeds', padrao: 'gerente' },
  recrutador: { nome: 'Aparecer como recrutador', padrao: 'recrutador' },
};

function regras(acao) {
  const linhas = repo.listar(acao);
  const porModo = (modo) => linhas.filter((l) => l.modo === modo).map((l) => l.cargo_id);
  const padrao = {
    gerente: [config.cargoGerente],
    membro: [config.cargoMembro, config.cargoGerente],
    recrutador: [config.cargoRecrutador],
  }[PERMISSOES[acao].padrao];
  const permitidos = porModo('permitir');
  return { permitidos: permitidos.length ? permitidos : padrao, bloqueados: porModo('bloquear') };
}

/** Cargos que efetivamente têm a permissão. */
function cargosDe(acao) {
  const { permitidos, bloqueados } = regras(acao);
  return [...new Set(permitidos)].filter((c) => !bloqueados.includes(c));
}

function pode(interaction, acao) {
  if (interaction.memberPermissions.has(PermissionFlagsBits.Administrator)) return true;
  const cargos = interaction.member.roles.cache;
  const { permitidos, bloqueados } = regras(acao);
  return !bloqueados.some((c) => cargos.has(c)) && permitidos.some((c) => cargos.has(c));
}

/** Guarda: avisa e retorna false quando o acesso é negado. */
async function exigir(interaction, acao) {
  if (pode(interaction, acao)) return true;
  await responder(interaction, `⛔ Sem permissão: ${PERMISSOES[acao].nome}.`);
  return false;
}

module.exports = { PERMISSOES, regras, cargosDe, pode, exigir };
