
const login = document.getElementById('login');
const panel = document.getElementById('panel');
const formulario = document.getElementById('form-login');
const mensajeLogin = document.getElementById('mensaje-login');
const mensajePanel = document.getElementById('mensaje-panel');
const galeria = document.getElementById('galeria-admin');

let fotosActuales = [];
let filtroActual = 'todas';

// Iniciar sesión
formulario.addEventListener('submit', async (event) => {
  event.preventDefault();

  const password = document.getElementById('password').value;

  mensajeLogin.textContent = 'Verificando...';

  try {
    const respuesta = await fetch('/api/admin/login', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({ password })
    });

    const resultado = await respuesta.json();

    if (!respuesta.ok) {
      throw new Error(resultado.mensaje);
    }

    await iniciarPanel();

  } catch (error) {
    mensajeLogin.textContent = error.message;
  }
});

// Comprobar sesión existente al abrir la página
async function comprobarSesion() {
  try {
    const respuesta = await fetch('/api/admin/sesion');

    if (respuesta.ok) {
      await iniciarPanel();
    }
  } catch (error) {
    console.error(error);
  }
}

// Mostrar panel
async function iniciarPanel() {
  login.hidden = true;
  panel.hidden = false;

  await cargarFotos();
}

// Cargar fotografías
async function cargarFotos() {
  mensajePanel.textContent = 'Cargando fotografías...';
  galeria.innerHTML = '';

  try {
    const respuesta = await fetch('/api/admin/fotos');

    if (respuesta.status === 401) {
      cerrarPanel();
      return;
    }

    const resultado = await respuesta.json();

    if (!respuesta.ok) {
      throw new Error(resultado.mensaje);
    }

    fotosActuales = resultado.fotos;

    actualizarEstadisticas();
    mostrarFotos();

    mensajePanel.textContent = '';

  } catch (error) {
    mensajePanel.textContent = error.message;
  }
}

// Estadísticas
function actualizarEstadisticas() {
  document.getElementById('total-fotos').textContent =
    fotosActuales.length;

  document.getElementById('total-pendientes').textContent =
    fotosActuales.filter(f => f.estado === 'pendiente').length;

  document.getElementById('total-aprobadas').textContent =
    fotosActuales.filter(f => f.estado === 'aprobada').length;

  document.getElementById('total-rechazadas').textContent =
    fotosActuales.filter(f => f.estado === 'rechazada').length;
}

// Mostrar fotografías
function mostrarFotos() {
  galeria.innerHTML = '';

  const fotos = filtroActual === 'todas'
    ? fotosActuales
    : fotosActuales.filter(f => f.estado === filtroActual);

  if (fotos.length === 0) {
    const vacio = document.createElement('div');
    vacio.className = 'vacio';
    vacio.textContent = 'No hay fotografías en esta categoría.';
    galeria.appendChild(vacio);
    return;
  }

  fotos.forEach(foto => {
    const tarjeta = document.createElement('article');
    tarjeta.className = 'foto-admin';

    const imagen = document.createElement('img');
    imagen.src = foto.url_foto;
    imagen.alt = 'Fotografía enviada por un invitado';
    imagen.loading = 'lazy';

    const info = document.createElement('div');
    info.className = 'foto-info';

    const nombre = document.createElement('strong');
    nombre.textContent = foto.nombre_invitado;

    const fecha = document.createElement('small');
    fecha.textContent = new Date(foto.fecha_subida).toLocaleString('es-AR');

    const estado = document.createElement('span');
    estado.className = 'estado';
    estado.textContent = foto.estado;

    const acciones = document.createElement('div');
    acciones.className = 'acciones';

    if (foto.estado !== 'aprobada') {
      acciones.appendChild(
        crearBoton('Aprobar', 'btn-aprobar', () =>
          cambiarEstado(foto.id, 'aprobada')
        )
      );
    }

    if (foto.estado !== 'rechazada') {
      acciones.appendChild(
        crearBoton('Rechazar', 'btn-rechazar', () =>
          cambiarEstado(foto.id, 'rechazada')
        )
      );
    }

    if (foto.estado !== 'pendiente') {
      acciones.appendChild(
        crearBoton('Pendiente', 'btn-pendiente', () =>
          cambiarEstado(foto.id, 'pendiente')
        )
      );
    }

    acciones.appendChild(
      crearBoton('Eliminar', 'btn-eliminar', () =>
        eliminarFoto(foto.id)
      )
    );

    info.append(nombre, fecha, estado, acciones);
    tarjeta.append(imagen, info);
    galeria.appendChild(tarjeta);
  });
}

// Crear botones
function crearBoton(texto, clase, accion) {
  const boton = document.createElement('button');

  boton.type = 'button';
  boton.className = clase;
  boton.textContent = texto;
  boton.addEventListener('click', accion);

  return boton;
}

// Cambiar estado
async function cambiarEstado(id, estado) {
  try {
    const respuesta = await fetch(`/api/admin/fotos/${id}/estado`, {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({ estado })
    });

    const resultado = await respuesta.json();

    if (!respuesta.ok) {
      throw new Error(resultado.mensaje);
    }

    await cargarFotos();

  } catch (error) {
    alert(error.message);
  }
}

// Eliminar fotografía
async function eliminarFoto(id) {
  const confirmar = confirm(
    '¿Estás seguro de que querés eliminar esta fotografía? Esta acción no se puede deshacer.'
  );

  if (!confirmar) return;

  try {
    const respuesta = await fetch(`/api/admin/fotos/${id}`, {
      method: 'DELETE'
    });

    const resultado = await respuesta.json();

    if (!respuesta.ok) {
      throw new Error(resultado.mensaje);
    }

    await cargarFotos();

  } catch (error) {
    alert(error.message);
  }
}

// Filtros
document.querySelectorAll('.filtro').forEach(boton => {
  boton.addEventListener('click', () => {
    document.querySelectorAll('.filtro').forEach(b =>
      b.classList.remove('activo')
    );

    boton.classList.add('activo');
    filtroActual = boton.dataset.estado;

    mostrarFotos();
  });
});

// Cerrar sesión
document.getElementById('btn-logout').addEventListener('click', async () => {
  try {
    await fetch('/api/admin/logout', {
      method: 'POST'
    });
  } finally {
    cerrarPanel();
  }
});

function cerrarPanel() {
  login.hidden = false;
  panel.hidden = true;
  formulario.reset();
  mensajeLogin.textContent = 'Sesión cerrada.';
  fotosActuales = [];
  galeria.innerHTML = '';
}

// Comenzar
comprobarSesion();
