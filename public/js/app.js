

const formulario = document.getElementById('formulario-fotos');
const inputFotos = document.getElementById('fotos');
const vistaPrevia = document.getElementById('vista-previa');
const mensaje = document.getElementById('mensaje');

let archivosSeleccionados = [];

inputFotos.addEventListener('change', () => {
  const nuevosArchivos = Array.from(inputFotos.files);

  for (const archivo of nuevosArchivos) {
    if (!archivo.type.startsWith('image/')) continue;

    const yaExiste = archivosSeleccionados.some(
      existente =>
        existente.name === archivo.name &&
        existente.size === archivo.size &&
        existente.lastModified === archivo.lastModified
    );

    if (!yaExiste) {
      archivosSeleccionados.push(archivo);
    }
  }

  actualizarInput();
  mostrarVistaPrevia();
});

function actualizarInput() {
  const transferencia = new DataTransfer();

  archivosSeleccionados.forEach(archivo => {
    transferencia.items.add(archivo);
  });

  inputFotos.files = transferencia.files;
}

function mostrarVistaPrevia() {
  vistaPrevia.innerHTML = '';

  if (archivosSeleccionados.length === 0) {
    return;
  }

  const titulo = document.createElement('p');
  titulo.className = 'titulo-previa';
  titulo.textContent =
    `Fotografías seleccionadas (${archivosSeleccionados.length})`;

  vistaPrevia.appendChild(titulo);

  const galeria = document.createElement('div');
  galeria.className = 'galeria-previa';

  archivosSeleccionados.forEach((archivo, indice) => {
    const contenedor = document.createElement('div');
    contenedor.className = 'foto-previa';

    const imagen = document.createElement('img');
    const url = URL.createObjectURL(archivo);

    imagen.src = url;
    imagen.alt = `Fotografía ${indice + 1}`;

    imagen.onload = () => URL.revokeObjectURL(url);

    const boton = document.createElement('button');
    boton.type = 'button';
    boton.className = 'eliminar-foto';
    boton.textContent = '×';
    boton.setAttribute('aria-label', 'Quitar fotografía');

    boton.addEventListener('click', () => {
      archivosSeleccionados.splice(indice, 1);
      actualizarInput();
      mostrarVistaPrevia();
    });

    contenedor.appendChild(imagen);
    contenedor.appendChild(boton);
    galeria.appendChild(contenedor);
  });

  vistaPrevia.appendChild(galeria);
}

formulario.addEventListener('submit', async (event) => {
  event.preventDefault();

  const nombre = document.getElementById('nombre').value.trim();

  if (!nombre || archivosSeleccionados.length === 0) {
    mensaje.textContent = 'Ingresá tu nombre y seleccioná fotografías.';
    return;
  }

  const datos = new FormData();

  datos.append('nombre', nombre);

  archivosSeleccionados.forEach(archivo => {
    datos.append('fotos', archivo);
  });

  const boton = formulario.querySelector('button[type="submit"]');

  boton.disabled = true;
  boton.textContent = 'Subiendo fotografías...';

  mensaje.textContent = 'Estamos guardando tus recuerdos.';

  try {
    const respuesta = await fetch('/api/fotos', {
      method: 'POST',
      body: datos
    });

    const resultado = await respuesta.json();

    if (!respuesta.ok) {
      throw new Error(resultado.mensaje);
    }

    mensaje.textContent = resultado.mensaje;

    formulario.reset();
    archivosSeleccionados = [];
    actualizarInput();
    mostrarVistaPrevia();

  } catch (error) {
    mensaje.textContent = error.message || 'Ocurrió un error al subir las fotografías.';

  } finally {
    boton.disabled = false;
    boton.innerHTML = 'Compartir recuerdos <span>♡</span>';
  }
});
