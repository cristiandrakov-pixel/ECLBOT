// Registra os Slash Commands no servidor (atualização imediata).
const { REST, Routes } = require('discord.js');
const config = require('./config');
const { carregarComandos } = require('./handlers/loader');

const body = [...carregarComandos().values()].map((comando) => comando.data.toJSON());

new REST()
  .setToken(config.token)
  .put(Routes.applicationGuildCommands(config.clientId, config.guildId), { body })
  .then((lista) => console.log(`${lista.length} comandos registrados.`))
  .catch((erro) => {
    console.error(erro);
    process.exit(1);
  });
