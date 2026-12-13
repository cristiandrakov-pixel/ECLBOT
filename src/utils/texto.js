const { EmbedBuilder, escapeMarkdown } = require('discord.js');

// Identidade visual do bot: altere a cor e o rodapé aqui.
const ROSA = 0xff4fa3;
const RODAPE = '🌸 Gestão da Facção';

const criarEmbed = (titulo) =>
  new EmbedBuilder().setColor(ROSA).setTitle(titulo).setFooter({ text: RODAPE }).setTimestamp();

// O marcador no início do texto define o título do aviso.
const TITULOS = {
  '✅': '🩷 ・ Tudo certo',
  '❌': '🎀 ・ Não foi possível',
  '⛔': '🎀 ・ Acesso restrito',
  '🚫': '🎀 ・ Indisponível',
  '⚠️': '🌸 ・ Atenção',
  '⏳': '🌸 ・ Aguarde um momento',
};

function aviso(texto) {
  const marca = Object.keys(TITULOS).find((m) => texto.startsWith(m));
  return criarEmbed(TITULOS[marca] ?? '🌸 ・ Informação').setDescription(marca ? texto.slice(marca.length).trim() : texto);
}

/** Converte qualquer texto simples em embed rosa. */
function comoEmbed(payload) {
  if (typeof payload === 'string') return { embeds: [aviso(payload)] };
  if (!payload.content || payload.embeds) return payload;
  return { ...payload, content: '', embeds: [aviso(payload.content)] };
}

/** Barra de ocupação/progresso, ex: ▰▰▰▱▱▱▱▱▱▱ */
function barra(atual, total) {
  const cheios = Math.round(Math.min(atual / total, 1) * 10);
  return '▰'.repeat(cheios) + '▱'.repeat(10 - cheios);
}

/** Neutraliza markdown e links mascarados em texto digitado por usuários. */
const limpar = (texto) => escapeMarkdown(String(texto)).replace(/\[/g, '\\[');

const numero = (n) => n.toLocaleString('pt-BR');

/** Junta linhas sem estourar o limite de um embed. */
function limitarLinhas(linhas, max) {
  let saida = '';
  for (let i = 0; i < linhas.length; i++) {
    const proxima = saida ? `${saida}\n${linhas[i]}` : linhas[i];
    if (proxima.length > max - 20) return `${saida}\n… +${linhas.length - i}`;
    saida = proxima;
  }
  return saida;
}

/** Aceita "1500", "1.500" ou "R$ 1.500"; retorna null se inválido. */
function lerQuantidade(texto) {
  const limpo = texto.replace(/r\$|\s/gi, '');
  if (!/^(\d+|\d{1,3}(\.\d{3})+)$/.test(limpo)) return null;
  const valor = Number(limpo.replaceAll('.', ''));
  return valor > 0 && valor <= 1e12 ? valor : null;
}

module.exports = { ROSA, RODAPE, criarEmbed, aviso, comoEmbed, barra, limpar, numero, limitarLinhas, lerQuantidade };
