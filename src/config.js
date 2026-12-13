// Carrega e valida as variáveis de ambiente.
const path = require('node:path');
require('dotenv').config({ path: path.join(__dirname, '..', '.env'), quiet: true });

const CHAVES = {
  token: 'DISCORD_TOKEN',
  clientId: 'CLIENT_ID',
  guildId: 'GUILD_ID',
  cargoGerente: 'CARGO_GERENTE_ID',
  cargoMembro: 'CARGO_MEMBRO_ID',
  canalAprovacao: 'CANAL_APROVACAO_ID',
  canalLogSetagem: 'CANAL_LOG_SETAGEM_ID',
  canalLogFarm: 'CANAL_LOG_FARM_ID',
  canalLogTickets: 'CANAL_LOG_TICKETS_ID',
  canalLogAcoes: 'CANAL_LOG_ACOES_ID',
  canalAcoes: 'CANAL_ACOES_ID',
  categoriaTickets: 'CATEGORIA_TICKETS_ID',
  categoriaFarm: 'CATEGORIA_FARM_ID',
};

const faltando = Object.values(CHAVES).filter((env) => !process.env[env]?.trim());
if (faltando.length) {
  console.error(`Variáveis ausentes no .env: ${faltando.join(', ')}`);
  process.exit(1);
}

const config = Object.fromEntries(
  Object.entries(CHAVES).map(([chave, env]) => [chave, process.env[env].trim()]),
);
// Cargo cujos membros aparecem em "Quem recrutou".
config.cargoRecrutador = process.env.CARGO_RECRUTADOR_ID?.trim() || '1572428048463302676';
config.timezone = process.env.TIMEZONE?.trim() || 'America/Sao_Paulo';

module.exports = config;
