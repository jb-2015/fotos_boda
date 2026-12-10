
const galeria = document.getElementById('galeria');
const mensaje = document.getElementById('mensaje');
const cantidad = document.getElementById('cantidad-fotos');

const visor = document.getElementById('visor');
const imagenAmpliada = document.getElementById('imagen-ampliada');
const contador = document.getElementById('contador-fotos');

const botonCerrar = document.getElementById('cerrar-visor');
const botonAnterior = document.getElementById('foto-anterior');
const botonSiguiente = document.getElementById('foto-siguiente');

let fotosGaleria = [];
let indiceActual = 0;
let inicioDeslizamiento = 0;

async function cargarGaleria() {
  try {
    const respuesta = await fetch('/api/galeria');
    const resultado = await respuesta.json();

    if (!respuesta.ok) {
      throw new Error(resultado.mensaje);
    }

    fotosGaleria = resultado.fotos;

    galeria.innerHTML = '';

    cantidad.textContent =
      `${fotosGaleria.length} fotografías compartidas`;

    if (fotosGaleria.length === 0) {
      mensaje.textContent =
        'Pronto aparecerán aquí los recuerdos de nuestro día.';
      return;
    }

    mensaje.textContent = '';

    fotosGaleria.forEach((foto, indice) => {
      const tarjeta = document.createElement('div');
      tarjeta.className = 'foto';
      tarjeta.tabIndex = 0;
      tarjeta.setAttribute('role', 'button');
      tarjeta.setAttribute('aria-label', `Ver fotografía ${indice + 1}`);

      const imagen = document.createElement('img');

      imagen.src = foto.url_foto;
      imagen.alt = `Recuerdo compartido por un invitado`;
      imagen.loading = 'lazy';

      tarjeta.appendChild(imagen);

      tarjeta.addEventListener('click', () => {
        abrirVisor(indice);
      });

      tarjeta.addEventListener('keydown', (event) => {
        if (event.key === 'Enter' || event.key === ' ') {
          event.preventDefault();
          abrirVisor(indice);
        }
      });

      galeria.appendChild(tarjeta);
    });

  } catch (error) {
    console.error(error);
    mensaje.textContent =
      'No pudimos cargar las fotografías. Intentá nuevamente.';
  }
}

// Abrir fotografía
function abrirVisor(indice) {
  indiceActual = indice;

  actualizarVisor();

  visor.classList.add('abierto');
  visor.setAttribute('aria-hidden', 'false');

  document.body.style.overflow = 'hidden';
}

// Actualizar fotografía ampliada
function actualizarVisor() {
  const foto = fotosGaleria[indiceActual];

  if (!foto) return;

  imagenAmpliada.src = foto.url_foto;
  contador.textContent =
    `${indiceActual + 1} de ${fotosGaleria.length}`;
}

// Fotografía anterior
function anterior() {
  if (fotosGaleria.length === 0) return;

  indiceActual =
    (indiceActual - 1 + fotosGaleria.length) % fotosGaleria.length;

  actualizarVisor();
}

// Fotografía siguiente
function siguiente() {
  if (fotosGaleria.length === 0) return;

  indiceActual =
    (indiceActual + 1) % fotosGaleria.length;

  actualizarVisor();
}

// Cerrar visor
function cerrarVisor() {
  visor.classList.remove('abierto');
  visor.setAttribute('aria-hidden', 'true');

  imagenAmpliada.src = '';
  document.body.style.overflow = '';
}

botonCerrar.addEventListener('click', cerrarVisor);
botonAnterior.addEventListener('click', anterior);
botonSiguiente.addEventListener('click', siguiente);

// Cerrar al tocar el fondo oscuro
visor.addEventListener('click', (event) => {
  if (event.target === visor) {
    cerrarVisor();
  }
});

// Navegación con teclado
document.addEventListener('keydown', (event) => {
  if (!visor.classList.contains('abierto')) return;

  if (event.key === 'Escape') cerrarVisor();
  if (event.key === 'ArrowLeft') anterior();
  if (event.key === 'ArrowRight') siguiente();
});

// Deslizar con el dedo en celulares
visor.addEventListener('touchstart', (event) => {
  inicioDeslizamiento = event.changedTouches[0].clientX;
}, { passive: true });

visor.addEventListener('touchend', (event) => {
  const finalDeslizamiento = event.changedTouches[0].clientX;
  const diferencia = finalDeslizamiento - inicioDeslizamiento;

  if (Math.abs(diferencia) < 50) return;

  if (diferencia > 0) {
    anterior();
  } else {
    siguiente();
  }
}, { passive: true });

// Cargar galería
cargarGaleria();

// Actualizar cada 30 segundos, excepto mientras se visualiza una foto
setInterval(() => {
  if (!visor.classList.contains('abierto')) {
    cargarGaleria();
  }
}, 30000);
