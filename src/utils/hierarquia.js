// Painel de hierarquia da ECLIPSE: seções e ordem fixas, membros conforme os cargos do Discord.
const { EmbedBuilder, RESTJSONErrorCodes } = require('discord.js');
const config = require('../config');
const paineis = require('../database/painelRepo');
const permissaoRepo = require('../database/permissaoRepo');
const { ROSA } = require('./texto');

// [chave, emoji, nome]. O nome é usado para achar o cargo no Discord.
const SECOES = [
  ['👑 Ⅰ. ALTA LIDERANÇA', [['lider', '👑', 'Líder'], ['sublider', '💎', 'Sub-Líder'], ['frente', '⚔️', 'Frente']]],
  ['🛡️ Ⅱ. RESPONSÁVEIS', [['resprec', '🛡️', 'Resp. Recrutamento'], ['respelite', '💗', 'Resp. Elite']]],
  ['🏆 Ⅲ. GERÊNCIA GERAL', [['gerentegeral', '🏆', 'Gerente Geral']]],
  ['⚙️ Ⅳ. GERÊNCIAS SETORIAIS', [
    ['gvendas', '💰', 'Gerente de Vendas'], ['gfarm', '🌾', 'Gerente de Farm'],
    ['grec', '📋', 'Gerente de Recrutamento'], ['gelite', '💎', 'Gerente de Elite'], ['gacao', '⚔️', 'Gerente de Ação'],
  ]],
  ['💠 Ⅴ. INTEGRANTES', [
    ['elite', '👑', 'Elite'], ['recrutador', '🎥', 'Recrutador'], ['membro', '🖤', 'Membro'], ['morador', '🏠', 'Morador'],
  ]],
];
const POSICOES = SECOES.flatMap(([, cargos]) => cargos).map(([chave, emoji, nome]) => ({ chave, emoji, nome }));

/** Ignora emojis, acentos, espaços e pontuação ao comparar nomes. */
const simplificar = (t) => t.normalize('NFD').toLowerCase().replace(/[^a-z0-9]/g, '');

/** Cargo vinculado por comando ou, sem vínculo, o de mesmo nome no servidor. */
function cargoDe(guild, posicao) {
  const vinculo = permissaoRepo.listar(`hier:${posicao.chave}`)[0]?.cargo_id;
  if (vinculo) return guild.roles.cache.get(vinculo);
  return [...guild.roles.cache.values()]
    .filter((c) => c.name && simplificar(c.name) === simplificar(posicao.nome))
    .sort((a, b) => b.position - a.position)[0];
}

function vincular(chave, cargoId) {
  for (const l of permissaoRepo.listar(`hier:${chave}`)) permissaoRepo.remover(`hier:${chave}`, l.cargo_id);
  if (cargoId) permissaoRepo.definir(`hier:${chave}`, cargoId, 'permitir');
}

function montarHierarquia(guild) {
  const vistos = new Set(); // cada pessoa aparece só no cargo mais alto
  let sobra = 4600; // o Discord limita a soma dos embeds a 6000 caracteres
  let numero = 0;

  const embeds = SECOES.map(([titulo, cargos]) => {
    let usadoNaSecao = 0;
    const blocos = cargos.map(([chave, emoji, nome]) => {
      const cargo = cargoDe(guild, { chave, nome });
      const cabecalho = `**${++numero}. ${emoji} ${nome}**`;
      if (!cargo) return `${cabecalho}\n> *Cargo não vinculado*`;

      const membros = [...cargo.members.values()]
        .filter((m) => !m.user.bot && !vistos.has(m.id))
        .sort((a, b) => a.displayName.localeCompare(b.displayName, 'pt-BR'));
      membros.forEach((m) => vistos.add(m.id));
      if (!membros.length) return `${cabecalho}\n> *Vago*`;

      const nomes = [];
      for (const membro of membros) {
        const mencao = `<@${membro.id}>`;
        const custo = mencao.length + 3;
        if (custo > sobra || usadoNaSecao + custo > 3500) break;
        nomes.push(mencao);
        sobra -= custo;
        usadoNaSecao += custo;
      }
      if (nomes.length < membros.length) nomes.push(`+${membros.length - nomes.length}`);
      return `${cabecalho}\n> ${nomes.join(' ・ ')}`;
    });
    return new EmbedBuilder().setColor(ROSA).setDescription(`### ${titulo}\n${blocos.join('\n\n')}`);
  });

  embeds[0].setTitle('🌒 HIERARQUIA OFICIAL — ECLIPSE').setThumbnail(guild.iconURL());
  embeds.at(-1).setFooter({ text: '🌑 ECLIPSE ・ Disciplina • Respeito • Lealdade' }).setTimestamp();
  return { embeds };
}

async function atualizarHierarquia(client) {
  const painel = paineis.obter('hierarquia');
  if (!painel) return;
  try {
    const canal = await client.channels.fetch(painel.canal_id);
    await canal.messages.edit(painel.mensagem_id, montarHierarquia(client.guilds.cache.get(config.guildId)));
  } catch (erro) {
    const { UnknownChannel, UnknownMessage } = RESTJSONErrorCodes;
    if ([UnknownChannel, UnknownMessage].includes(erro.code)) paineis.remover('hierarquia');
    else console.error('[hierarquia]', erro.message);
  }
}

// Junta várias mudanças de cargo seguidas em uma única edição.
let espera;
function agendarHierarquia(client) {
  clearTimeout(espera);
  espera = setTimeout(() => atualizarHierarquia(client), 3000);
}

module.exports = { POSICOES, cargoDe, vincular, montarHierarquia, atualizarHierarquia, agendarHierarquia };
