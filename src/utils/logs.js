/** Envia para um canal de log; retorna false (sem lançar erro) se falhar. */
async function enviarLog(client, canalId, payload) {
  try {
    const canal = await client.channels.fetch(canalId);
    await canal.send(payload);
    return true;
  } catch (erro) {
    console.error(`[log ${canalId}]`, erro.message);
    return false;
  }
}

module.exports = { enviarLog };
