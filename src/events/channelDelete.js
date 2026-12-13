// Limpa o registro de canais de ticket ou farm apagados manualmente.
const { Events } = require('discord.js');
const tickets = require('../database/ticketRepo');
const canaisFarm = require('../database/canalFarmRepo');

module.exports = {
  name: Events.ChannelDelete,
  execute(canal) {
    tickets.fecharPorCanal(canal.id);
    canaisFarm.removerPorCanal(canal.id);
  },
};
