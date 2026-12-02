// Recordatorios sin servidor: genera un archivo de calendario (.ics) con
// eventos diarios repetidos. Se importa en Google Calendar, el calendario del
// celular u Outlook, y el teléfono avisa solo, aunque la página esté cerrada.

const dos = (n) => String(n).padStart(2, '0');

// RFC 5545: en los textos se escapan \ ; , y saltos de línea (si no, algunos calendarios
// cortan la descripción en la primera coma).
const texto = (t) => String(t).replace(/\\/g, '\\\\').replace(/;/g, '\\;').replace(/,/g, '\\,').replace(/\r?\n/g, '\\n');

// RFC 5545: líneas de máximo 75 bytes; las siguientes empiezan con un espacio.
function plegar(linea) {
  const bytes = new TextEncoder();
  const partes = [];
  let actual = '';
  for (const c of linea) {
    if (bytes.encode(actual + c).length > (partes.length ? 74 : 75)) { partes.push(actual); actual = ''; }
    actual += c;
  }
  partes.push(actual);
  return partes.join('\r\n ');
}

function fechaLocal(d, hora) {
  const [h, m] = hora.split(':');
  return `${d.getFullYear()}${dos(d.getMonth() + 1)}${dos(d.getDate())}T${dos(h)}${dos(m)}00`;
}

/**
 * @param {{titulo:string, descripcion:string, hora:string, dias?:string}[]} eventos
 *   hora "HH:MM"; dias en formato RRULE BYDAY (por defecto todos los días).
 */
export function crearICS(eventos) {
  const hoy = new Date();
  const sello = new Date().toISOString().replace(/[-:]/g, '').split('.')[0] + 'Z';
  const lineas = [
    'BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Manos Grandes Dientes Chiquitos//ES', 'CALSCALE:GREGORIAN',
  ];
  eventos.forEach((ev, i) => {
    lineas.push(
      'BEGIN:VEVENT',
      `UID:mgdc-${sello}-${i}@manosgrandes`,
      `DTSTAMP:${sello}`,
      `DTSTART:${fechaLocal(hoy, ev.hora)}`,
      'DURATION:PT5M',
      `RRULE:FREQ=WEEKLY;BYDAY=${ev.dias || 'MO,TU,WE,TH,FR,SA,SU'}`,
      `SUMMARY:${texto(ev.titulo)}`,
      `DESCRIPTION:${texto(ev.descripcion)}`,
      'BEGIN:VALARM', 'ACTION:DISPLAY', `DESCRIPTION:${texto(ev.titulo)}`, 'TRIGGER:PT0M', 'END:VALARM',
      'END:VEVENT',
    );
  });
  lineas.push('END:VCALENDAR');
  return lineas.map(plegar).join('\r\n');
}
