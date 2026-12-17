// BancoAndino · animaciones comunes a las dos partes
const reducir = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

// 1. Escena 3D de la portada, solo en la Parte 1 (si falla, se muestra un dibujo simple)
const hero3d = document.getElementById('hero-3d');
if (hero3d) {
  import('./escena.js')
    .then((modulo) => modulo.iniciarEscena())
    .catch((error) => {
      console.error(error);
      hero3d.classList.add('sin-3d');
    });
}

// 2. Números: 850000 → "850 000" (espacio fino como separador de miles)
function formatear(valor, decimales) {
  const [entero, decimal] = valor.toFixed(decimales).split('.');
  const conEspacios = entero.replace(/\B(?=(\d{3})+(?!\d))/g, '\u202f');
  return decimal ? `${conEspacios}.${decimal}` : conEspacios;
}

function textoContador(el, valor) {
  const decimales = parseInt(el.dataset.decimales || '0', 10);
  return (el.dataset.prefijo || '') + formatear(valor, decimales) + (el.dataset.sufijo || '');
}

function contar(el) {
  const meta = parseFloat(el.dataset.contar);
  if (reducir) {
    el.textContent = textoContador(el, meta);
    return;
  }
  const duracion = 1600;
  const inicio = performance.now();
  function paso(ahora) {
    const p = Math.min(1, (ahora - inicio) / duracion);
    const suavizado = 1 - Math.pow(1 - p, 3);
    el.textContent = textoContador(el, meta * suavizado);
    if (p < 1) requestAnimationFrame(paso);
  }
  requestAnimationFrame(paso);
}

// Los contadores empiezan en cero hasta que se ven
const contadores = document.querySelectorAll('[data-contar]');
if (!reducir) contadores.forEach((el) => { el.textContent = textoContador(el, 0); });

// 3. Aparición al hacer scroll
const observador = new IntersectionObserver((entradas) => {
  for (const entrada of entradas) {
    if (!entrada.isIntersecting) continue;
    entrada.target.classList.add('visible');
    entrada.target.querySelectorAll('[data-contar]').forEach(contar);
    observador.unobserve(entrada.target);
  }
}, { threshold: 0.2 });
document.querySelectorAll('.revelar').forEach((el) => observador.observe(el));

// 4. Barra de progreso
const barra = document.getElementById('progreso');
function alDesplazar() {
  const maximo = document.documentElement.scrollHeight - window.innerHeight;
  barra.style.transform = `scaleX(${maximo > 0 ? window.scrollY / maximo : 0})`;
}
window.addEventListener('scroll', alDesplazar, { passive: true });
alDesplazar();

// 5. Puntos de navegación: marca la sección que estás viendo
const enlaces = [...document.querySelectorAll('.puntos a')];
const observadorSecciones = new IntersectionObserver((entradas) => {
  for (const entrada of entradas) {
    if (!entrada.isIntersecting) continue;
    enlaces.forEach((a) => a.classList.toggle('activo', a.getAttribute('href') === `#${entrada.target.id}`));
  }
}, { rootMargin: '-45% 0px -50% 0px' });
document.querySelectorAll('[data-seccion]').forEach((s) => observadorSecciones.observe(s));

// 6. El medidor de TPS (solo en la Parte 1)
if (document.getElementById('medidor')) iniciarMedidor();

function iniciarMedidor() {
const ESCENARIOS = {
  promedio: {
    valor: 32, nivel: 'ok', estado: 'Holgado', titulo: 'Un día promedio',
    texto: '2.8 millones de transacciones ÷ 86 400 segundos que tiene un día = <b>≈ 32 por segundo</b>. Visto así, sobra capacidad. Pero nadie opera de forma pareja durante el día.',
  },
  punta: {
    valor: 90, nivel: 'ok', estado: 'Normal', titulo: 'Hora punta',
    texto: 'Suponemos que el 70 % de las operaciones ocurre entre las 8:00 y las 20:00 (≈ 45 por segundo) y que en la hora más cargada se duplica: <b>≈ 90 por segundo</b>.',
  },
  finmes: {
    valor: 450, nivel: 'alerta', estado: 'Al límite', titulo: 'Fin de mes',
    texto: 'El caso dice que a fin de mes las transacciones suben 400 %: se multiplican por 5. 90 × 5 = <b>≈ 450 por segundo</b>. Es el 90 % de lo que aguanta.',
  },
  app: {
    valor: 550, nivel: 'peligro', estado: '¡Saturado!', titulo: 'Fin de mes + una app tipo Yape',
    texto: 'Si conectamos una app de pagos directo al mainframe y suma, por ejemplo, 100 por segundo más: <b>≈ 550</b>. Se pasa del techo: las operaciones hacen cola, se ponen lentas o fallan.',
  },
};
const ORDEN = ['promedio', 'punta', 'finmes', 'app'];

const medidor = document.getElementById('medidor');
const aguja = document.getElementById('aguja');
const arco = document.getElementById('arco-valor');
const numero = document.getElementById('tps-num');
const estado = document.getElementById('tps-estado');
const explicacion = document.getElementById('tps-explica');
const botones = [...document.querySelectorAll('[data-esc]')];
const botonReproducir = document.getElementById('reproducir');

let valorMostrado = 0;
let animacionNumero = 0;

function animarNumero(destino) {
  cancelAnimationFrame(animacionNumero);
  const desde = valorMostrado;
  if (reducir) {
    valorMostrado = destino;
    numero.textContent = destino;
    return;
  }
  const inicio = performance.now();
  const duracion = 1000;
  function paso(ahora) {
    const p = Math.min(1, (ahora - inicio) / duracion);
    const suavizado = 1 - Math.pow(1 - p, 3);
    valorMostrado = Math.round(desde + (destino - desde) * suavizado);
    numero.textContent = valorMostrado;
    if (p < 1) animacionNumero = requestAnimationFrame(paso);
  }
  animacionNumero = requestAnimationFrame(paso);
}

function mostrar(clave) {
  const e = ESCENARIOS[clave];
  const valor = Math.min(e.valor, 600);
  aguja.style.transform = `rotate(${-90 + (180 * valor) / 600}deg)`;
  arco.style.strokeDasharray = `${valor} 600`;
  medidor.dataset.nivel = e.nivel;
  estado.textContent = e.estado;
  explicacion.innerHTML = `<h3>${e.titulo}</h3><p>${e.texto}</p>`;
  animarNumero(e.valor);
  botones.forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.esc === clave)));

  medidor.classList.remove('sacudir');
  if (e.nivel === 'peligro' && !reducir) {
    void medidor.offsetWidth; // reinicia la animación
    setTimeout(() => medidor.classList.add('sacudir'), 700);
  }
}

let recorrido = 0;
function detenerRecorrido() {
  clearInterval(recorrido);
  recorrido = 0;
  botonReproducir.textContent = '▶ Recorrer los cuatro momentos';
}

botones.forEach((b) => b.addEventListener('click', () => {
  detenerRecorrido();
  mostrar(b.dataset.esc);
}));

botonReproducir.addEventListener('click', () => {
  if (recorrido) {
    detenerRecorrido();
    return;
  }
  let i = 0;
  mostrar(ORDEN[i]);
  botonReproducir.textContent = '■ Detener';
  recorrido = setInterval(() => {
    i++;
    if (i >= ORDEN.length) {
      detenerRecorrido();
      return;
    }
    mostrar(ORDEN[i]);
  }, 3600);
});

// La primera vez que se ve el medidor, arranca en el día promedio
const observadorMedidor = new IntersectionObserver(([entrada]) => {
  if (!entrada.isIntersecting) return;
  mostrar('promedio');
  observadorMedidor.disconnect();
}, { threshold: 0.4 });
observadorMedidor.observe(medidor);
}
