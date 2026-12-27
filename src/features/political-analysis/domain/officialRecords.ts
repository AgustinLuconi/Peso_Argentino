/**
 * Datos cargados a mano: no hay una fuente automática. Al actualizarlos, cambiar también la fecha y el enlace.
 */
export const RIGI = {
  asOf: '26/12/2026',
  approvedProjects: 32,
  submittedProjects: 57,
  approvedUsdMillions: 131_467,
  submittedUsdMillions: 266_717,
  source: {
    label: 'La Nación',
    url: 'https://www.lanacion.com.ar/economia/rigi-en-2026-se-aprobaron-32-proyectos-por-una-inversion-total-de-us131467-millones-nid26122026/',
  },
  official: 'https://www.argentina.gob.ar/economia/rigi',
} as const;

export const NORMS = [
  {
    id: 'Ley 27.742',
    name: 'Ley Bases',
    date: 'Julio de 2024',
    summary: 'Facultades delegadas por un año, privatizaciones, cambios laborales y creación del RIGI.',
    url: 'https://www.argentina.gob.ar/normativa/nacional/norma-401266',
  },
  {
    id: 'Ley 27.743',
    name: 'Paquete fiscal',
    date: 'Julio de 2024',
    summary: 'Moratoria, blanqueo de capitales y cambios en Ganancias, Bienes Personales y monotributo.',
    url: 'https://www.argentina.gob.ar/normativa/nacional/norma-401268',
  },
  {
    id: 'DNU 70/2023',
    name: 'Desregulación de la economía',
    date: 'Diciembre de 2023',
    summary:
      'Derogó y modificó decenas de leyes, entre ellas la de alquileres. El Senado lo rechazó en marzo de 2024, pero un DNU solo cae si lo rechazan las dos cámaras.',
    url: 'https://www.argentina.gob.ar/normativa/nacional/395521/texto',
  },
] as const;
