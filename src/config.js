// Todo lo que hay que cambiar a mano está aquí.
// Deja '' en lo que aún no tengas: la web se adapta sola.
export const config = {
  // Usuario de TikTok sin la @. Ej.: 'pandorascrate'
  tiktok: 'pandorascrate',

  // Enlace del formulario de Tally. Ej.: 'https://tally.so/r/abc123'
  formulario: 'https://tally.so/r/BEBXqQ',

  // Segundo formulario de Tally, para recomendar vinilos. Vacío: la sección no se muestra
  formularioVinilos: 'https://tally.so/r/RWLzkP',

  // ID del proyecto de Firebase, para los likes y la tier list. Vacío: no se muestran. Ej.: 'pandoras-crate-1a2b3'
  firebase: 'pandoras-crate',

  // Caja de Pandora: '3d' (cofre) o 'plano' (la caja de madera de antes)
  cofre: '3d',

  // Ranking de likes: 'barras' (los 10 primeros) o 'niveles' (tier list S/A/B/C)
  ranking: 'barras',

  // Segundos que suena cada canción. El fragmento oficial de iTunes dura 30 como mucho
  segundosFragmento: 10,

  // Posición inicial del control de volumen, de 0 a 1. Después manda lo que elija cada persona
  volumen: 0.5,

  // PRUEBA: música de Spotify mientras se navega. false: no aparece
  musica: true,

  // ID de Amazon Afiliados. Ej.: 'pandoras-21'
  // Al ponerlo se añade a los enlaces de Amazon y aparece el aviso obligatorio.
  amazonId: 'pandorascrate-21',

  // Días que tienen que pasar desde el vídeo para poder pedir otra vez esa canción
  diasSinRepetir: 30,

  // Datos del aviso legal
  titular: '',
  correo: 'pandorascratesupport@gmail.com',
};
