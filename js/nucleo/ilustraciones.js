// Ilustraciones a color de cada módulo (SVG propio, estilo plano con volumen suave).
// Reemplazan a los emojis: se ven iguales en todos los equipos y combinan con la paleta.
// Uso: ilustracion('juegos') → <svg>. Se adaptan al tamaño del contenedor.

const PIEL = '#F7C9A6';
const PIEL2 = '#E9AD86';
const TINTA = '#2B2550';

const cara = (x, y, s = 1) => `
  <circle cx="${x - 3.2 * s}" cy="${y}" r="${1.4 * s}" fill="${TINTA}"/>
  <circle cx="${x + 3.2 * s}" cy="${y}" r="${1.4 * s}" fill="${TINTA}"/>
  <path d="M${x - 2.4 * s} ${y + 3.2 * s}q${2.4 * s} ${2.2 * s} ${4.8 * s} 0" stroke="${TINTA}" stroke-width="${1.5 * s}" stroke-linecap="round" fill="none"/>
  <circle cx="${x - 5.6 * s}" cy="${y + 3 * s}" r="${1.5 * s}" fill="#FF8FA3" opacity=".55"/>
  <circle cx="${x + 5.6 * s}" cy="${y + 3 * s}" r="${1.5 * s}" fill="#FF8FA3" opacity=".55"/>`;

const D = {
  // Casa con techo coral, puerta violeta y chimenea
  inicio: `
    <rect x="41" y="12" width="7" height="14" rx="2.5" fill="#E35D4B"/>
    <rect x="13" y="29" width="38" height="27" rx="6" fill="#FFD98A"/>
    <rect x="13" y="49" width="38" height="7" rx="3.5" fill="#F5C15C"/>
    <path d="M7.5 31.5 29.4 12.6a4 4 0 0 1 5.2 0l21.9 18.9c1.7 1.5.7 4.5-1.6 4.5H9.1c-2.3 0-3.3-3-1.6-4.5Z" fill="#FF7E6B"/>
    <path d="M12 29 30.5 13.3a2.4 2.4 0 0 1 3 0" stroke="#fff" stroke-opacity=".45" stroke-width="2.4" stroke-linecap="round" fill="none"/>
    <rect x="26" y="39" width="12" height="17" rx="6" fill="#7B5CFA"/>
    <circle cx="34.5" cy="48" r="1.3" fill="#FFD98A"/>
    <rect x="41" y="39" width="7" height="7" rx="2" fill="#8FD3FF"/>
    <rect x="16" y="39" width="7" height="7" rx="2" fill="#8FD3FF"/>`,

  // Control de videojuego violeta con botones de colores
  juegos: `
    <path d="M17 19h30c6.4 0 11.8 4.7 12.8 11l2 13.4a7.8 7.8 0 0 1-13.4 6.4L43 44H21l-5.4 5.8a7.8 7.8 0 0 1-13.4-6.4l2-13.4C5.2 23.7 10.6 19 17 19Z" fill="#7B5CFA"/>
    <path d="M21 44h22l5.4 5.8a7.8 7.8 0 0 0 13.4-6.4l-.4-2.6c-2 3.6-7 4.6-10.4 1.6L47 38H17l-4 4.4c-3.4 3-8.4 2-10.4-1.6l-.4 2.6a7.8 7.8 0 0 0 13.4 6.4Z" fill="#5A3BE0"/>
    <path d="M14 23.5c1.6-.9 3.3-1.4 5-1.4h26" stroke="#fff" stroke-opacity=".35" stroke-width="2.4" stroke-linecap="round" fill="none"/>
    <rect x="13" y="29.2" width="13" height="4.6" rx="2.3" fill="#fff"/>
    <rect x="17.2" y="25" width="4.6" height="13" rx="2.3" fill="#fff"/>
    <circle cx="44" cy="28.5" r="3.4" fill="#FFD166"/>
    <circle cx="50.5" cy="34" r="3.4" fill="#FF7E9B"/>
    <circle cx="37.5" cy="34" r="3.4" fill="#6ED3A6"/>
    <circle cx="44" cy="39.5" r="3.4" fill="#8FD3FF"/>`,

  // Libro abierto con tapa verde y una estrellita
  cuentos: `
    <path d="M5 21a4 4 0 0 1 4-4h46a4 4 0 0 1 4 4v29a4 4 0 0 1-4 4H9a4 4 0 0 1-4-4Z" fill="#2FA77A"/>
    <path d="M9 15.5c7.4-2.6 15-2.2 21.5 1.6V51c-6.6-3.6-14-4-21.5-1.6Z" fill="#fff"/>
    <path d="M55 15.5c-7.4-2.6-15-2.2-21.5 1.6V51c6.6-3.6 14-4 21.5-1.6Z" fill="#F1EEFF"/>
    <path d="M30.5 17.1V51M33.5 17.1V51" stroke="#DDD6FA" stroke-width="1.5"/>
    <path d="M14 24.5c3.6-.9 7.4-.6 11 .9M14 30.5c3.6-.9 7.4-.6 11 .9M14 36.5c3.6-.9 7.4-.6 11 .9M39 25.4c3.6-1.5 7.4-1.8 11-.9M39 31.4c3.6-1.5 7.4-1.8 11-.9" stroke="#C9C0F2" stroke-width="2" stroke-linecap="round" fill="none"/>
    <path d="M45 34.5l1.6 3.3 3.6.5-2.6 2.5.6 3.6-3.2-1.7-3.2 1.7.6-3.6-2.6-2.5 3.6-.5Z" fill="#FFD166"/>
    <path d="M50 7l1 2.2 2.3.3-1.7 1.6.4 2.3-2-1.1-2 1.1.4-2.3-1.7-1.6 2.3-.3Z" fill="#FFD166"/>`,

  // Familia: mamá, niña y papá abrazados, con un corazón
  guias: `
    <path d="M32 9.5c-1.5-3-6.5-2.4-6.5 1.5 0 3 4 5.4 6.5 7.2 2.5-1.8 6.5-4.2 6.5-7.2 0-3.9-5-4.5-6.5-1.5Z" fill="#FF5C7A"/>
    <path d="M4 60v-6.5C4 45.5 9.6 40 17.5 40S31 45.5 31 53.5V60Z" fill="#7B5CFA"/>
    <path d="M33 60v-6.5C33 45.5 38.6 40 46.5 40S60 45.5 60 53.5V60Z" fill="#FF7E9B"/>
    <circle cx="17.5" cy="29" r="9" fill="${PIEL}"/>
    <path d="M8.6 27.5c0-6 4.2-9.6 9-9.6 4.6 0 8.6 3 8.9 8.2-3.6.2-8-1.2-10.4-4-1.2 2.6-4 4.6-7.5 5.4Z" fill="#5B3A29"/>
    ${cara(17.5, 30, .9)}
    <circle cx="46.5" cy="29" r="9" fill="${PIEL2}"/>
    <path d="M37 31c-1.2-8.4 3.4-13.2 9.6-13.2 6 0 10.6 4.6 9.4 13.2-.4 3.6-1 7-2.4 9.2l-1.6-.6c1.4-2.4 1.8-5.6 1.6-8.6-4.4-.4-9-2.6-11-6-1.4 3.2-3.4 5-5.6 6 0 3 .4 6.2 1.8 8.6l-1.6.6C38 38 37.4 34.6 37 31Z" fill="#2E2040"/>
    ${cara(46.5, 30, .9)}
    <path d="M21 60v-4.5c0-6.4 4.9-11 11-11s11 4.6 11 11V60Z" fill="#FFD166"/>
    <circle cx="23.6" cy="35" r="3.4" fill="#8A5A3B"/>
    <circle cx="40.4" cy="35" r="3.4" fill="#8A5A3B"/>
    <circle cx="32" cy="38" r="7.6" fill="${PIEL}"/>
    <path d="M24.6 37c0-5 3.4-7.8 7.4-7.8s7.4 2.8 7.4 7.8c-3-.2-6-1.6-7.4-3.8-1.4 2.2-4.4 3.6-7.4 3.8Z" fill="#8A5A3B"/>
    ${cara(32, 39, .75)}`,

  // Reloj despertador naranja con campanas
  recordatorios: `
    <path d="M17 52l-4 5M47 52l4 5" stroke="#E0702E" stroke-width="4" stroke-linecap="round"/>
    <path d="M9.5 19.5a8.5 8.5 0 0 1 12-12Z" fill="#FF7E6B"/>
    <path d="M54.5 19.5a8.5 8.5 0 0 0-12-12Z" fill="#FF7E6B"/>
    <rect x="29" y="9" width="6" height="7" rx="2" fill="#E0702E"/>
    <circle cx="32" cy="35" r="21" fill="#FFA24C"/>
    <circle cx="32" cy="35" r="16" fill="#fff"/>
    <path d="M19.5 26.5a15.5 15.5 0 0 1 9-6.6" stroke="#FFE1C4" stroke-width="2.6" stroke-linecap="round" fill="none"/>
    <circle cx="32" cy="22.5" r="1.4" fill="#C9C0F2"/><circle cx="44.5" cy="35" r="1.4" fill="#C9C0F2"/>
    <circle cx="32" cy="47.5" r="1.4" fill="#C9C0F2"/><circle cx="19.5" cy="35" r="1.4" fill="#C9C0F2"/>
    <path d="M32 35V26M32 35l6.5 4" stroke="${TINTA}" stroke-width="3" stroke-linecap="round"/>
    <circle cx="32" cy="35" r="2.6" fill="#FF5C7A"/>`,

  // Pizarra con gráfica de barras
  docentes: `
    <path d="M22 50l-5 9M42 50l5 9" stroke="#C98A3A" stroke-width="3.5" stroke-linecap="round"/>
    <rect x="5" y="9" width="54" height="42" rx="7" fill="#FFB347"/>
    <rect x="9.5" y="13.5" width="45" height="33" rx="4" fill="#2F9E78"/>
    <rect x="16" y="32" width="6" height="10" rx="2" fill="#fff"/>
    <rect x="26" y="25" width="6" height="17" rx="2" fill="#FFD166"/>
    <rect x="36" y="19" width="6" height="23" rx="2" fill="#FF9FB4"/>
    <path d="M15 24.5l8-5 7 3 9-6" stroke="#fff" stroke-opacity=".55" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" fill="none"/>
    <path d="M46 42h4" stroke="#fff" stroke-width="2.5" stroke-linecap="round"/>`,

  // Dos globos de conversación
  foro: `
    <path d="M24 8h24a11 11 0 0 1 11 11v6a11 11 0 0 1-11 11h-1l1.5 7-9-7H24a11 11 0 0 1-11-11v-6A11 11 0 0 1 24 8Z" fill="#8FD3FF"/>
    <path d="M16 24h22a10 10 0 0 1 10 10v7a10 10 0 0 1-10 10H23l-9 7 1.5-7.2A10 10 0 0 1 6 41v-7a10 10 0 0 1 10-10Z" fill="#FF7E9B"/>
    <path d="M12 30a7 7 0 0 1 5-3" stroke="#fff" stroke-opacity=".5" stroke-width="2.4" stroke-linecap="round" fill="none"/>
    <circle cx="18" cy="37.5" r="2.6" fill="#fff"/><circle cx="27" cy="37.5" r="2.6" fill="#fff"/><circle cx="36" cy="37.5" r="2.6" fill="#fff"/>`,

  // Sobre con una carta y corazón
  contacto: `
    <rect x="15" y="8" width="34" height="32" rx="4" fill="#fff"/>
    <path d="M32 26c-1.4-2.8-6-2.2-6 1.4 0 2.8 3.6 5 6 6.6 2.4-1.6 6-3.8 6-6.6 0-3.6-4.6-4.2-6-1.4Z" fill="#FF5C7A"/>
    <path d="M21 15h22M21 20h14" stroke="#DDD6FA" stroke-width="2.2" stroke-linecap="round"/>
    <path d="M6 28.5a5 5 0 0 1 2.2-4.1L15 20v12l17 11 17-11V20l6.8 4.4a5 5 0 0 1 2.2 4.1V52a5 5 0 0 1-5 5H11a5 5 0 0 1-5-5Z" fill="#FFC94D"/>
    <path d="M6.6 54.4 26.5 38.6a9 9 0 0 1 11 0l19.9 15.8A5 5 0 0 1 53 57H11a5 5 0 0 1-4.4-2.6Z" fill="#FFB020"/>`,

  // Estrella sonriente
  perfil: `
    <path d="M32 5.5c1.3 0 2.5.8 3 2l5.5 11.3 12.4 1.8c2.7.4 3.8 3.8 1.8 5.7l-9 8.7 2.1 12.4c.5 2.7-2.4 4.8-4.8 3.5L32 45l-11.1 5.9c-2.4 1.3-5.3-.8-4.8-3.5l2.1-12.4-9-8.7c-2-1.9-.9-5.3 1.8-5.7l12.4-1.8L29 7.5c.5-1.2 1.7-2 3-2Z" fill="#FFD166"/>
    <path d="M32 45l-11.1 5.9c-2.4 1.3-5.3-.8-4.8-3.5l.6-3.4c1 .6 2.3.7 3.4.1L32 38.6l11.9 5.5c1.1.6 2.4.5 3.4-.1l.6 3.4c.5 2.7-2.4 4.8-4.8 3.5Z" fill="#F5B321"/>
    <path d="M27 15.5l2.6-5.4" stroke="#fff" stroke-opacity=".6" stroke-width="2.4" stroke-linecap="round"/>
    ${cara(32, 29, 1.15)}`,

  // Persona con insignia
  cuenta: `
    <circle cx="32" cy="32" r="27" fill="#E6E0FF"/>
    <path d="M12.6 51a27 27 0 0 0 38.8 0c-1.6-8.4-9.6-13.5-19.4-13.5S14.2 42.6 12.6 51Z" fill="#7B5CFA"/>
    <circle cx="32" cy="25" r="10" fill="${PIEL}"/>
    <path d="M22 24c0-6.6 4.4-10.5 10-10.5S42 17.4 42 24c-4.4 0-9.4-1.8-11.8-5.2C28.6 21.6 25.6 23.6 22 24Z" fill="#5B3A29"/>
    ${cara(32, 26.5, .9)}
    <circle cx="46" cy="48" r="7" fill="#FFD166"/>
    <path d="M43 48l2 2 4-4" stroke="#fff" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" fill="none"/>`,

  // Calendario con estrella en el día marcado
  calendario: `
    <rect x="7" y="11" width="50" height="46" rx="8" fill="#fff"/>
    <path d="M7 19a8 8 0 0 1 8-8h34a8 8 0 0 1 8 8v6H7Z" fill="#FF7E6B"/>
    <rect x="17" y="6" width="5" height="11" rx="2.5" fill="#7B5CFA"/>
    <rect x="42" y="6" width="5" height="11" rx="2.5" fill="#7B5CFA"/>
    <g fill="#E6E0FF"><rect x="13" y="31" width="8" height="7" rx="2"/><rect x="25" y="31" width="8" height="7" rx="2"/><rect x="13" y="42" width="8" height="7" rx="2"/><rect x="37" y="42" width="8" height="7" rx="2"/><rect x="25" y="42" width="8" height="7" rx="2"/></g>
    <rect x="37" y="30" width="11" height="9" rx="2.5" fill="#FFD166"/>
    <path d="m42.5 31.4.9 1.8 2 .3-1.4 1.4.3 2-1.8-.9-1.8.9.3-2-1.4-1.4 2-.3Z" fill="#fff"/>
    <rect x="7" y="11" width="50" height="46" rx="8" fill="none" stroke="#E6E0FF" stroke-width="2"/>`,

  // Campana amarilla sonando
  campana: `
    <path d="M10 22a14 14 0 0 1 6-9M54 22a14 14 0 0 0-6-9" stroke="#FF7E9B" stroke-width="3.5" stroke-linecap="round" fill="none"/>
    <circle cx="32" cy="10" r="4" fill="#F5B321"/>
    <path d="M32 12c-10 0-16.5 7.5-16.5 17v9.5L10.5 46c-1 1.6.1 3.5 2 3.5h39c1.9 0 3-1.9 2-3.5l-5-7.5V29c0-9.5-6.5-17-16.5-17Z" fill="#FFD166"/>
    <path d="M10.5 46c-1 1.6.1 3.5 2 3.5h39c1.9 0 3-1.9 2-3.5l-1.6-2.4H12.1Z" fill="#F5B321"/>
    <path d="M21.5 30c0-5.6 3.4-10 8.4-11" stroke="#fff" stroke-opacity=".6" stroke-width="2.8" stroke-linecap="round" fill="none"/>
    <path d="M25 52.5a7 7 0 0 0 14 0Z" fill="#7B5CFA"/>`,

  // Celular con un diente sonriente en pantalla
  celular: `
    <rect x="15" y="4" width="34" height="56" rx="9" fill="#5A3BE0"/>
    <rect x="19" y="10" width="26" height="42" rx="4" fill="#E6F3FD"/>
    <rect x="27" y="6.5" width="10" height="2" rx="1" fill="#8C78F5"/>
    <path d="M26.4 22c-2.8 0-4.4 2.2-4.4 5 0 3 1.2 5 1.8 8 .6 3 1 6 3 6 1.8 0 1.8-3.4 2.4-5.4.4-1.2 1-1.6 2.8-1.6s2.4.4 2.8 1.6c.6 2 .6 5.4 2.4 5.4 2 0 2.4-3 3-6 .6-3 1.8-5 1.8-8 0-2.8-1.6-5-4.4-5-2 0-3 1.2-5.6 1.2s-3.6-1.2-5.6-1.2Z" fill="#fff" stroke="#C9C0F2" stroke-width="1.2"/>
    ${cara(32, 29, .55)}
    <circle cx="32" cy="56" r="1.8" fill="#8C78F5"/>`,

  // Escuela con bandera
  aula: `
    <path d="M32 6v10" stroke="#5A3BE0" stroke-width="2.5" stroke-linecap="round"/>
    <path d="M33 6h9l-2.5 3 2.5 3h-9Z" fill="#FF5C7A"/>
    <rect x="9" y="30" width="46" height="27" rx="4" fill="#FFD98A"/>
    <path d="M4.5 32.5 30 15.2a3.6 3.6 0 0 1 4 0l25.5 17.3c1.6 1.1.8 3.5-1.1 3.5H5.6c-1.9 0-2.7-2.4-1.1-3.5Z" fill="#7B5CFA"/>
    <circle cx="32" cy="27" r="4.5" fill="#fff"/>
    <path d="M32 25v2l1.4 1.2" stroke="${TINTA}" stroke-width="1.4" stroke-linecap="round" fill="none"/>
    <rect x="27" y="42" width="10" height="15" rx="5" fill="#FF7E6B"/>
    <rect x="14" y="40" width="8" height="8" rx="2" fill="#8FD3FF"/>
    <rect x="42" y="40" width="8" height="8" rx="2" fill="#8FD3FF"/>
    <rect x="9" y="53" width="46" height="4" rx="2" fill="#F5C15C"/>`,

  // Escudo con visto bueno
  admin: `
    <path d="M32 5 9 13v15c0 15 9.8 26.4 23 31 13.2-4.6 23-16 23-31V13Z" fill="#FF7E6B"/>
    <path d="M32 5v54c13.2-4.6 23-16 23-31V13Z" fill="#E35D4B"/>
    <path d="M32 12 16 17.6v10.6c0 10.6 6.8 18.8 16 22.4 9.2-3.6 16-11.8 16-22.4V17.6Z" fill="#fff" fill-opacity=".22"/>
    <path d="m22.5 32 6.5 6.5 12.5-13" stroke="#fff" stroke-width="5" stroke-linecap="round" stroke-linejoin="round" fill="none"/>`,
};

/** SVG a color del módulo `id` (o null si no hay ilustración). */
export function ilustracion(id, { clase = '' } = {}) {
  const d = D[id];
  if (!d) return null;
  return `<svg class="ilus ${clase}" viewBox="0 0 64 64" aria-hidden="true" focusable="false">${d}</svg>`;
}

/** Ilustración pequeña para poner al inicio de un título (reemplaza al emoji). */
export const ilusTitulo = (id) => `<span class="ilus-titulo">${ilustracion(id) || ''}</span>`;
