const { Events } = require('discord.js');
const config = require('../config');
const setagens = require('../database/setagemRepo');
const tickets = require('../database/ticketRepo');
const { atualizarCalendario } = require('../utils/calendario');
const { atualizarHierarquia } = require('../utils/hierarquia');
const { hojeISO } = require('../utils/datas');

module.exports = {
  name: Events.ClientReady,
  once: true,
  async execute(client) {
    // Libera registros que ficaram "em processamento" se o bot caiu no meio.
    setagens.destravar();
    tickets.destravar();

    console.log(`Online como ${client.user.tag}`);
    if (!client.guilds.cache.has(config.guildId)) console.warn('O bot não está no servidor GUILD_ID.');

    // Carrega os membros para que a lista de recrutadores abra na hora.
    await client.guilds.cache.get(config.guildId)?.members.fetch()
      .catch((erro) => console.error('[membros]', erro.message));

    await atualizarCalendario(client);
    await atualizarHierarquia(client);

    // Redesenha o calendário quando o dia vira (e, com isso, a semana).
    let dia = hojeISO();
    setInterval(() => {
      if (hojeISO() === dia) return;
      dia = hojeISO();
      atualizarCalendario(client);
    }, 5 * 60 * 1000);
  },
};
