// Ponto de entrada do bot.
const { Client, GatewayIntentBits } = require('discord.js');
const config = require('./config');
const db = require('./database/db');
const { registrarErrosGlobais } = require('./handlers/errorHandler');
const { carregarComandos, carregarComponentes, carregarEventos } = require('./handlers/loader');

registrarErrosGlobais();

const client = new Client({
  intents: [
    GatewayIntentBits.Guilds,
    GatewayIntentBits.GuildMembers, // privilegiada: lista os recrutadores pelo cargo
    GatewayIntentBits.GuildMessages,
    GatewayIntentBits.MessageContent, // privilegiada: necessária para o transcript
  ],
  // Texto digitado por usuários nunca dispara menções.
  allowedMentions: { parse: [] },
});

client.commands = carregarComandos();
client.components = carregarComponentes();
carregarEventos(client);

for (const sinal of ['SIGINT', 'SIGTERM']) {
  process.on(sinal, async () => {
    await client.destroy();
    db.close();
    process.exit(0);
  });
}

client.login(config.token).catch((erro) => {
  console.error('Falha no login:', erro.message);
  if (erro.message.includes('disallowed intents')) {
    console.error('Ative "Server Members Intent" e "Message Content Intent" no Developer Portal (aba Bot).');
  }
  process.exit(1);
});
