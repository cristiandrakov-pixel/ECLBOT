// Carregamento automático de comandos, componentes e eventos.
const fs = require('node:fs');
const path = require('node:path');
const { Collection } = require('discord.js');

function lerModulos(...partes) {
  const pasta = path.join(__dirname, '..', ...partes);
  return fs
    .readdirSync(pasta)
    .filter((arquivo) => arquivo.endsWith('.js'))
    .map((arquivo) => require(path.join(pasta, arquivo)));
}

const carregarComandos = () => new Collection(lerModulos('commands').map((c) => [c.data.name, c]));

// Componentes são roteados pelo prefixo do customId: "prefixo:acao:argumento".
const carregarComponentes = () =>
  new Collection(lerModulos('handlers', 'components').map((c) => [c.prefixo, c]));

function carregarEventos(client) {
  for (const evento of lerModulos('events').flat()) {
    const executar = (...args) =>
      Promise.resolve(evento.execute(...args)).catch((erro) => console.error(`[${evento.name}]`, erro));
    client[evento.once ? 'once' : 'on'](evento.name, executar);
  }
  client.on('error', (erro) => console.error('[client]', erro));
}

module.exports = { carregarComandos, carregarComponentes, carregarEventos };
