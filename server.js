import express from 'express';
import 'dotenv/config';
import { sql } from './db.js';
import cloudinary from './cloudinary.js';
import multer from 'multer';

import bcrypt from 'bcryptjs';
import {
  crearSesion,
  opcionesCookie,
  protegerAdmin
} from './auth.js';

const upload = multer({
  storage: multer.memoryStorage(),

  limits: {
    fileSize: 10 * 1024 * 1024, // 10 MB por foto
    files: 10
  },

  fileFilter: (req, file, callback) => {
    const formatosPermitidos = [
      'image/jpeg',
      'image/png',
      'image/webp'
    ];

    if (!formatosPermitidos.includes(file.mimetype)) {
      return callback(
        new Error('Formato no permitido. Usá JPG, PNG o WEBP.')
      );
    }

    callback(null, true);
  }
});

function subirCloudinary(archivo) {
  return new Promise((resolve, reject) => {
    const stream = cloudinary.uploader.upload_stream(
      {
        folder: 'fotos-boda',
        resource_type: 'image'
      },
      (error, resultado) => {
        if (error) {
          return reject(error);
        }

        resolve(resultado);
      }
    );

    stream.end(archivo.buffer);
  });
}

const app = express();
const PORT = process.env.PORT || 3000;

app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(express.static('public'));

// INICIAR SESIÓN DEL ADMINISTRADOR
app.post('/api/admin/login', async (req, res) => {
  try {
    const { password } = req.body;

    if (!password || typeof password !== 'string') {
      return res.status(400).json({
        ok: false,
        mensaje: 'Ingresá la contraseña.'
      });
    }

    const contraseñaValida = await bcrypt.compare(
      password,
      process.env.ADMIN_PASSWORD_HASH
    );

    if (!contraseñaValida) {
      return res.status(401).json({
        ok: false,
        mensaje: 'Contraseña incorrecta.'
      });
    }

    const token = await crearSesion();

    res.cookie('admin_session', token, opcionesCookie);

    res.json({
      ok: true,
      mensaje: 'Sesión iniciada correctamente.'
    });

  } catch (error) {
    console.error('Error al iniciar sesión:', error);

    res.status(500).json({
      ok: false,
      mensaje: 'No se pudo iniciar sesión.'
    });
  }
});


// VERIFICAR SESIÓN
app.get('/api/admin/sesion', protegerAdmin, (req, res) => {
  res.json({
    ok: true,
    mensaje: 'Sesión válida.'
  });
});


// CERRAR SESIÓN
app.post('/api/admin/logout', protegerAdmin, (req, res) => {
  const { maxAge, ...opcionesBorradoCookie } = opcionesCookie;

  res.clearCookie(
    'admin_session',
    opcionesBorradoCookie
  );

  res.json({
    ok: true,
    mensaje: 'Sesión cerrada correctamente.'
  });
});

app.get('/api/estado', async (req, res) => {
  try {
    const resultado = await sql`
      SELECT COUNT(*) AS total
      FROM fotos_evento
    `;

    res.json({
      ok: true,
      mensaje: 'Conexión con Neon funcionando',
      fotosRegistradas: Number(resultado[0].total)
    });

  } catch (error) {
    console.error('Error al consultar Neon:', error);
    res.status(500).json({
      ok: false,
      mensaje: 'Error de conexión con la base de datos'
    });
  }
});

app.get('/api/estado-cloudinary', async (req, res) => {
  try {
    const resultado = await cloudinary.api.ping();

    res.json({
      ok: true,
      mensaje: 'Conexión con Cloudinary funcionando',
      estado: resultado.status
    });

  } catch (error) {
    console.error('Error con Cloudinary:', error);

    res.status(500).json({
      ok: false,
      mensaje: 'No se pudo conectar con Cloudinary'
    });
  }
});

app.post(
  '/api/fotos',
  (req, res, next) => {
    upload.array('fotos', 10)(req, res, (error) => {
      if (error) {
        return res.status(400).json({
          ok: false,
          mensaje: error.message
        });
      }

      next();
    });
  },
  async (req, res) => {
    const nombre = req.body.nombre?.trim();

    if (!nombre || nombre.length > 100) {
      return res.status(400).json({
        ok: false,
        mensaje: 'Ingresá un nombre válido.'
      });
    }

    if (!req.files || req.files.length === 0) {
      return res.status(400).json({
        ok: false,
        mensaje: 'Seleccioná al menos una fotografía.'
      });
    }

    const fotosSubidas = [];

    try {
      for (const archivo of req.files) {
        const resultado = await subirCloudinary(archivo);

        const foto = {
          url: resultado.secure_url,
          publicId: resultado.public_id
        };

        fotosSubidas.push(foto);

        await sql`
          INSERT INTO fotos_evento (
            nombre_invitado,
            url_foto,
            public_id_cloudinary,
            estado
          )
          VALUES (
            ${nombre},
            ${foto.url},
            ${foto.publicId},
            'pendiente'
          )
        `;
      }

      res.status(201).json({
        ok: true,
        mensaje: '¡Tus fotografías fueron recibidas!',
        cantidad: fotosSubidas.length
      });

    } catch (error) {
      console.error('Error al guardar fotografías:', error);

      // Si falla el proceso, intentamos limpiar
      // tanto los registros como las imágenes subidas.
      for (const foto of fotosSubidas) {
        try {
          await sql`
            DELETE FROM fotos_evento
            WHERE public_id_cloudinary = ${foto.publicId}
          `;

          await cloudinary.uploader.destroy(foto.publicId);

        } catch (errorLimpieza) {
          console.error('Error durante la limpieza:', errorLimpieza);
        }
      }

      res.status(500).json({
        ok: false,
        mensaje: 'No se pudieron guardar todas las fotografías. Intentá nuevamente.'
      });
    }
  }
);

app.listen(PORT, () => {
  console.log(`Servidor iniciado en http://localhost:${PORT}`);
});