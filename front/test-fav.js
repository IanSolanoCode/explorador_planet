import { escribirEstado, leerEstado, mapaFavoritos } from './src/estado.js';

// Simular usuario logueado
escribirEstado('token', 'token-de-prueba');
escribirEstado('usuarioActual', { id: 1, name: 'Ana Pérez', role: 'user' });
escribirEstado('versionSesion', 1);
escribirEstado('peticionFavoritosActual', 1);

// Poblar el mapa con favoritos de prueba (TV + radio)
const tvFav = { id: 1, type: 'tv', itemId: '1', name: 'Canal Cultura', country: 'MX', streamUrl: 'https://ejemplo.test/cultura.m3u8', logo: null };
const radioFav = { id: 2, type: 'radio', itemId: '11', name: 'Radio Horizonte', country: 'MX', streamUrl: 'https://ejemplo.test/sur.mp3', logo: null };
mapaFavoritos().set('tv:1', tvFav);
mapaFavoritos().set('radio:11', radioFav);

// Forzar render
const evt = new Event('favoritos', { bubbles: true });
document.dispatchEvent(evt);
