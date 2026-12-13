// Mantém o processo vivo diante de erros não tratados.
function registrarErrosGlobais() {
  process.on('unhandledRejection', (motivo) => console.error('[unhandledRejection]', motivo));
  process.on('uncaughtException', (erro) => console.error('[uncaughtException]', erro));
}

module.exports = { registrarErrosGlobais };
