// Mantém o painel de hierarquia em dia quando cargos ou membros mudam.
const { Events } = require('discord.js');
const config = require('../config');
const { agendarHierarquia } = require('../utils/hierarquia');

const daqui = (guildId) => guildId === config.guildId;

module.exports = [
  {
    name: Events.GuildMemberUpdate,
    execute(antes, depois) {
      const iguais = !antes.partial && antes.roles.cache.size === depois.roles.cache.size
        && depois.roles.cache.every((_, id) => antes.roles.cache.has(id));
      if (daqui(depois.guild.id) && !iguais) agendarHierarquia(depois.client);
    },
  },
  {
    name: Events.GuildMemberRemove,
    execute: (membro) => daqui(membro.guild.id) && agendarHierarquia(membro.client),
  },
  {
    name: Events.GuildRoleCreate,
    execute: (cargo) => daqui(cargo.guild.id) && agendarHierarquia(cargo.client),
  },
  {
    name: Events.GuildRoleUpdate,
    execute: (_, cargo) => daqui(cargo.guild.id) && agendarHierarquia(cargo.client),
  },
  {
    name: Events.GuildRoleDelete,
    execute: (cargo) => daqui(cargo.guild.id) && agendarHierarquia(cargo.client),
  },
];
