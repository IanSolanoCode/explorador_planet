// Arnés CDP para el bloque 5 — inyecta token y fetch simulado antes de init().
// Uso: node tools/harness-cdp.mjs --token "token-de-prueba" --rol user|admin
// Luego la app se levanta en http://localhost:5173 y los endpoints /auth/me, /favorites, /admin/blocked
// son atendidos por el mock fetch. Todo lo demás sigue yendo a la API real.

import { spawn } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';

const args = Object.fromEntries(
  process.argv.slice(2).reduce((acc, v, i, arr) => {
    if (v.startsWith('--')) acc.push([v.slice(2), arr[i + 1]]);
    return acc;
  }, [])
);

const ETIQUETA = args.etiqueta || 'cdp';
const ROLE = args.rol || 'user'; // user o admin
const TOKEN = args.token || 'token-de-prueba';

const RAIZ_FRONT = 'C:\\Users\\ian\\Documents\\visual\\explorador_planet\\front';
const SALIDA = path.join(process.env.TEMP, 'explorador-cdp', ETIQUETA);
fs.mkdirSync(SALIDA, { recursive: true });

// 1. Inyectar token en localStorage antes de nada
const tokenInyectado = `
try { localStorage.setItem('explorador-planet:token', '${TOKEN}'); } catch {}
try { localStorage.setItem('explorador-planet:user', JSON.stringify({ id: 1, name: 'Test User', role: '${ROLE}' })); } catch {}
`;

// 2. Fetch simulado que responde los 3 endpoints críticos
const fetchMock = `
// Guardar el fetch original
const _fetchOriginal = window.fetch;

// Simulación simple: solo interceptamos las rutas conocidas
window.fetch = async function(url, options = {}) {
  // Parsear la URL completa (puede ser string o objeto Request)
  const pathName = typeof url === 'string' ? new URL(url, 'http://localhost').pathname : url.pathname;
  const metodo = options && options.method ? options.method : 'GET';
  const body = options && options.body ? options.body : null;

  // Normalizar path: quitar /api al principio si viene de VITE_API_URL
  let ruta = pathName;
  if (ruta.startsWith('/api')) ruta = ruta.slice(4);

  // ---- Endpoint /auth/me - determina el rol ----
  if (ruta === '/auth/me') {
    const role = '${ROLE}';
    const bodyText = body && typeof body === 'string' ? body : '';
    const data = bodyText.includes('admin') || bodyText.includes('role')
      ? { data: { user: { id: 1, name: 'Test', role } } }
      : { data: { user: { id: 1, name: 'Test User', role } } };
    return {
      ok: true,
      status: 200,
      statusText: 'OK',
      red: false,
      data: {
        json: () => Promise.resolve(data),
        text: () => Promise.resolve(JSON.stringify(data)),
        ok: true,
        status: 200,
        statusText: 'OK',
        url: '/auth/me'
      }
    };
  }

  // ---- Endpoint /favorites - devuelve lista de favoritos ----
  if (ruta === '/favorites') {
    // Simular 3 favoritos: 2 TV, 1 radio
    const favs = [
      { id: 1, type: 'tv', itemId: '1', name: 'Canal Cultura', country: 'MX', streamUrl: 'https://ejemplo.test/cultura.m3u8', logo: null },
      { id: 2, type: 'tv', itemId: '2', name: 'Deportes', country: 'ES', streamUrl: 'https://ejemplo.test/deportes.m3u8', logo: null },
      { id: 3, type: 'radio', itemId: '11', name: 'Radio Horizonte', country: 'MX', streamUrl: 'https://ejemplo.test/sur.mp3', logo: null }
    ];
    return {
      ok: true,
      status: 200,
      statusText: 'OK',
      red: false,
      data: {
        json: () => Promise.resolve({ data: { data: favs } }),
        text: () => Promise.resolve(JSON.stringify({ data: { data: favs } })),
        ok: true,
        status: 200,
        statusText: 'OK',
        url: '/favorites'
      }
    };
  }

  // ---- Endpoint /admin/blocked - devuelve bloqueos (solo admin) ----
  if (ruta === '/admin/blocked') {
    if ('${ROLE}' === 'admin') {
      const bloques = [
        { id: 1, type: 'tv', itemId: '5', reason: 'Contenido inapropiado', createdAt: new Date().toISOString() }
      ];
      return {
        ok: true,
        status: 201,
        statusText: 'Created',
        red: false,
        data: {
          json: () => Promise.resolve({ data: { data: bloques } }),
          text: () => Promise.resolve(JSON.stringify({ data: { data: bloques } })),
          ok: true,
          status: 201,
          statusText: 'Created',
          url: '/admin/blocked'
        }
      };
    } else {
      // user sin permisos: retorna 403
      return {
        ok: false,
        status: 403,
        statusText: 'Forbidden',
        red: false,
        data: {
          json: () => Promise.resolve({ data: { message: 'Admin required' } }),
          text: () => Promise.resolve(JSON.stringify({ data: { message: 'Admin required' } })),
          ok: false,
          status: 403,
          statusText: 'Forbidden',
          url: '/admin/blocked'
        }
      };
    }
  }

  // Cualquier otra ruta: pasar al fetch original
  return _fetchOriginal(url, options);
`;

console.log('Inyectando arnés CDP...');
console.log('Token:', TOKEN);
console.log('Rol:', ROLE);

// Escribir un script temporal que inyecta el arnés y luego inicia la app
const harnessScript = `
// Arnés CDP inyectado
${tokenInyectado}
${fetchMock}

// Ahora iniciar la aplicación Vite
import './main.js';
init().then(() => {
  console.log('Aplicación iniciada con arnés CDP');
}).catch(err => {
  console.error('Error al iniciar con arnés:', err);
});
`;

const harnessPath = path.join(SALIDA, 'harness-' + ETIQUETA + '.js');
fs.writeFileSync(harnessPath, harnessScript);
console.log('Harness script escrito en:', harnessPath);

// Levantar el servidor dev y abrir el navegador
const dev = spawn('npm', ['run', 'dev'], {
  cwd: RAIZ_FRONT,
  stdio: 'pipe',
  shell: true
});

dev.stdout.on('data', (data) => {
  process.stdout.write('[vite] ' + data);
});

dev.stderr.on('data', (data) => {
  process.stderr.write('[vite-err] ' + data);
});

// Esperar a que el servidor esté listo
let intentos = 0;
const maxIntentos = 50; // ~5 segundos con 100ms cada uno

function intentarIniciar() {
  const script = fs.readFileSync(harnessPath, 'utf8');
  const contenido = fs.readFileSync(harnessPath, 'utf8');
  
  // Usar eval inside a new VM to execute the harness after vite is ready
  // For now, just report status
  intentos++;
  if (intentos >= maxIntentos) {
    console.log('Timeout esperando al servidor Vite. El harness se dejó escrito para usar manualmente.');
    process.exit(0);
  }
  setTimeout(() => {
    // Verificar si el puerto 5173 está respondiendo
    try {
      const http = require('http');
      http.get('http://localhost:5173', (res) => {
        console.log('Servidor Vite listo. El arnés ya está inyectado en harness-' + ETIQUETA + '.js');
        console.log('Para usarlo:');
        console.log('1. Abre http://localhost:5173 en tu navegador');
        console.log('2. Abre la consola y ejecuta:');
        console.log('   import \'' + harnessPath + '\');');
        process.exit(0);
      }).on('error', () => {
        intentarIniciar();
      });
    } catch (e) {
      intentarIniciar();
    }
  }, 100);
}

intentarIniciar();