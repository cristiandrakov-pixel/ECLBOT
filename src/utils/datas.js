// Datas são tratadas como strings ISO (AAAA-MM-DD) para evitar erros de fuso.
const config = require('../config');

const DIAS = ['Domingo', 'Segunda', 'Terça', 'Quarta', 'Quinta', 'Sexta', 'Sábado'];

const hojeISO = (agora = new Date()) =>
  new Intl.DateTimeFormat('en-CA', {
    timeZone: config.timezone, year: 'numeric', month: '2-digit', day: '2-digit',
  }).format(agora);

const paraData = (iso) => new Date(`${iso}T00:00:00Z`);
const somarDias = (iso, dias) => {
  const d = paraData(iso);
  d.setUTCDate(d.getUTCDate() + dias);
  return d.toISOString().slice(0, 10);
};

const diaSemana = (iso) => DIAS[paraData(iso).getUTCDay()];
const curta = (iso) => `${iso.slice(8, 10)}/${iso.slice(5, 7)}`;
/** Segunda-feira da semana da data. */
const inicioSemana = (iso) => somarDias(iso, -((paraData(iso).getUTCDay() + 6) % 7));

const semAcento = (t) => t.normalize('NFD').replace(/\p{Diacritic}/gu, '').toLowerCase();

/**
 * Lê "DD/MM" ou "DD/MM terça". Retorna { iso } ou { erro }.
 * Datas já passadas só viram o ano seguinte se caírem em até 180 dias (virada de ano).
 */
function lerData(texto, hoje = hojeISO()) {
  const m = texto.trim().match(/^(\d{1,2})\/(\d{1,2})(?:[\s,-]+(.+))?$/);
  if (!m) return { erro: 'Data inválida. Use DD/MM (ex: 15/12).' };
  const [, dia, mes, nomeDia] = m;

  const montar = (ano) => {
    const iso = `${ano}-${mes.padStart(2, '0')}-${dia.padStart(2, '0')}`;
    const d = paraData(iso);
    return !Number.isNaN(d.getTime()) && d.toISOString().startsWith(iso) ? iso : null;
  };

  const ano = Number(hoje.slice(0, 4));
  let iso = montar(ano);
  if (!iso || iso < hoje) {
    const proximo = montar(ano + 1);
    if (proximo && proximo <= somarDias(hoje, 180)) iso = proximo;
    else return { erro: iso ? 'Essa data já passou.' : 'Essa data não existe.' };
  }

  if (nomeDia) {
    const informado = semAcento(nomeDia.trim()).replace(/[\s-]*feira$/, '');
    const real = semAcento(diaSemana(iso));
    if (informado.length < 3 || !real.startsWith(informado)) {
      return { erro: `${curta(iso)} cai em ${diaSemana(iso)}, não em "${nomeDia.trim()}".` };
    }
  }
  return { iso };
}

/** Aceita "20:00", "20h" ou "20h30"; retorna "HH:MM" ou null. */
function lerHorario(texto) {
  const m = texto.trim().match(/^([01]?\d|2[0-3])(?:[:h]([0-5]\d)|h)$/i);
  return m ? `${m[1].padStart(2, '0')}:${m[2] ?? '00'}` : null;
}

module.exports = { DIAS, hojeISO, somarDias, diaSemana, curta, inicioSemana, lerData, lerHorario };
