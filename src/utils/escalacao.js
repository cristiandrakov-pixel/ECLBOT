// Canal fixo onde as escalações são publicadas.
const config = require('../config');
const eventos = require('../database/eventoRepo');
const paineis = require('../database/painelRepo');
const { montarEvento } = require('./eventoView');

const canalId = () => paineis.obter('escalacao')?.canal_id ?? config.canalAcoes;
const definirCanal = (id) => paineis.salvar('escalacao', id, '');

/** Publica (ou republica) a escalação, mantendo os inscritos. */
async function publicar(client, evento) {
  const canal = await client.channels.fetch(canalId());
  const mensagem = await canal.send(montarEvento(evento));
  if (evento.mensagem_id) {
    const anterior = await client.channels.fetch(evento.canal_id).catch(() => null);
    await anterior?.messages.delete(evento.mensagem_id).catch(() => {});
  }
  eventos.definirMensagem(evento.id, canal.id, mensagem.id);
}

module.exports = { canalId, definirCanal, publicar };
