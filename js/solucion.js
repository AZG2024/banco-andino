// BancoAndino · Parte 2: las animaciones interactivas de la solución
const reducir = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const COLOR = {
  ambar: '#F5A623', cafe: '#FF8A3D', verde: '#34D399', rojo: '#F4525A', gris: '#6B7385',
};

// Llama a alCuadro(dt) en cada cuadro, solo mientras el elemento está a la vista
function mientrasSeVe(elemento, alCuadro) {
  let visible = false;
  let anterior = 0;
  function cuadro(ahora) {
    if (!visible) return;
    const dt = Math.min((ahora - anterior) / 1000, 0.05);
    anterior = ahora;
    alCuadro(dt);
    requestAnimationFrame(cuadro);
  }
  new IntersectionObserver(([entrada]) => {
    if (entrada.isIntersecting && !visible) {
      visible = true;
      anterior = performance.now();
      requestAnimationFrame(cuadro);
    } else if (!entrada.isIntersecting) {
      visible = false;
    }
  }).observe(elemento);
}

/* ---------- Paso 5 · Un pago con SAGA ---------- */
function iniciarSaga() {
  const svg = document.getElementById('saga-svg');
  if (!svg) return;
  const punto = svg.querySelector('#saga-punto');
  const estado = svg.querySelector('#saga-estado');
  const log = document.getElementById('saga-log');
  const rutas = {};
  svg.querySelectorAll('[data-ruta]').forEach((uso) => {
    rutas[uso.dataset.ruta] = { uso, camino: svg.querySelector(uso.getAttribute('href')) };
  });
  const nodos = {};
  svg.querySelectorAll('[data-p]').forEach((g) => { nodos[g.dataset.p] = g; });
  const comps = [1, 2, 3].map((n) => svg.querySelector(`#comp-${n}`));
  let corrida = 0;

  function ponerEstado(clave, texto) {
    svg.dataset.estado = clave;
    estado.textContent = texto;
  }

  function limpiar() {
    corrida++;
    Object.values(nodos).forEach((n) => n.classList.remove('ok', 'error', 'comp', 'activo'));
    Object.values(rutas).forEach((r) => r.uso.classList.remove('activa'));
    comps.forEach((c) => c.classList.remove('visible'));
    punto.setAttribute('opacity', 0);
    log.replaceChildren();
    ponerEstado('espera', 'Esperando');
  }

  function anotar(html, tipo) {
    const li = document.createElement('li');
    li.className = tipo;
    li.innerHTML = html; // textos fijos de este archivo
    log.append(li);
  }

  // Mueve el punto por una ruta (ida o vuelta) y espera a que llegue
  function viajar(clave, inverso, color, id) {
    const { uso, camino } = rutas[clave];
    uso.classList.add('activa');
    punto.style.fill = color;
    punto.setAttribute('opacity', 1);
    const largo = camino.getTotalLength();
    const duracion = reducir ? 0 : 750;
    const inicio = performance.now();
    return new Promise((listo) => {
      function paso(ahora) {
        if (id !== corrida) return listo();
        const p = duracion ? Math.min(1, (ahora - inicio) / duracion) : 1;
        const e = p < 0.5 ? 2 * p * p : 1 - Math.pow(-2 * p + 2, 2) / 2;
        const pt = camino.getPointAtLength(largo * (inverso ? 1 - e : e));
        punto.setAttribute('cx', pt.x);
        punto.setAttribute('cy', pt.y);
        if (p < 1) requestAnimationFrame(paso);
        else {
          uso.classList.remove('activa');
          listo();
        }
      }
      requestAnimationFrame(paso);
    });
  }

  const pausa = (ms) => new Promise((r) => setTimeout(r, reducir ? 0 : ms));

  async function correr(falla) {
    limpiar();
    const id = corrida;
    const sigue = () => id === corrida;

    ponerEstado('proceso', 'En proceso');
    anotar('📱 Ana toca <b>Pagar S/ 50</b>. Pagos crea la operación <b>OP-7F3</b>, con su clave única.', 'info');
    await viajar('0', false, COLOR.ambar, id); if (!sigue()) return;
    nodos.orq.classList.add('activo');

    const textos = {
      1: '<b>Paso 1 ✔</b> Antifraude revisa el pago y reserva S/ 50 del límite diario de Ana.',
      2: '<b>Paso 2 ✔</b> El adaptador le pide al core debitar S/ 50 a Ana, con la clave OP-7F3.',
      3: '<b>Paso 3 ✔</b> El core abona S/ 50 a Luis.',
      4: '<b>Paso 4 ✔</b> Notificaciones avisa a Ana y a Luis.',
    };

    for (const n of ['1', '2', '3', '4']) {
      await viajar(n, false, COLOR.ambar, id); if (!sigue()) return;

      if (falla && n === '3') {
        nodos[3].classList.add('error');
        comps[2].classList.add('visible');
        anotar('<b>Paso 3 ✖</b> El abono a Luis falla: su banco no responde.', 'error');
        await viajar('3', true, COLOR.rojo, id); if (!sigue()) return;

        ponerEstado('compensando', 'Compensando');
        await pausa(300); if (!sigue()) return;
        await viajar('2', false, COLOR.cafe, id); if (!sigue()) return;
        nodos[2].classList.replace('ok', 'comp');
        comps[1].classList.add('visible');
        anotar('<b>Deshacer el 2 ↺</b> Se reversa el débito: Ana recupera sus S/ 50.', 'comp');
        await viajar('2', true, COLOR.cafe, id); if (!sigue()) return;

        await viajar('1', false, COLOR.cafe, id); if (!sigue()) return;
        nodos[1].classList.replace('ok', 'comp');
        comps[0].classList.add('visible');
        anotar('<b>Deshacer el 1 ↺</b> Se libera el límite que se había reservado.', 'comp');
        await viajar('1', true, COLOR.cafe, id); if (!sigue()) return;

        await viajar('4', false, COLOR.ambar, id); if (!sigue()) return;
        nodos[4].classList.add('ok');
        anotar('📩 Ana recibe: «Tu pago no se realizó. Tus S/ 50 ya están de vuelta».', 'info');
        await viajar('4', true, COLOR.verde, id); if (!sigue()) return;

        ponerEstado('revertido', 'Revertido');
        punto.setAttribute('opacity', 0);
        anotar('Resultado: <b>nadie perdió dinero</b>, y cada paso quedó registrado en Kafka para la SBS.', 'fin');
        return;
      }

      nodos[n].classList.add('ok');
      anotar(textos[n], 'ok');
      await viajar(n, true, COLOR.verde, id); if (!sigue()) return;
    }

    ponerEstado('completado', 'Completado');
    punto.setAttribute('opacity', 0);
    anotar('Resultado: <b>pago completado</b>. Cada paso quedó registrado como evento en Kafka (trazabilidad para la SBS).', 'fin');
  }

  document.getElementById('saga-ok').addEventListener('click', () => correr(false));
  document.getElementById('saga-falla').addEventListener('click', () => correr(true));
  document.getElementById('saga-reiniciar').addEventListener('click', () => {
    limpiar();
    anotar('Elige un caso arriba para ver el pago avanzar.', 'info');
  });
}

/* ---------- Paso 6 · Dos toques, un solo cobro ---------- */
function iniciarIdempotencia() {
  const svg = document.getElementById('idem-svg');
  if (!svg) return;
  const ruta = svg.querySelector('#idem-ruta');
  const a = svg.querySelector('#idem-a');
  const b = svg.querySelector('#idem-b');
  const nota = svg.querySelector('#idem-nota');
  const cuenta = svg.querySelector('#idem-cuenta');
  const adaptador = svg.querySelector('#idem-adapt');
  const largo = ruta.getTotalLength();
  const EN_ADAPTADOR = (635 - 105) / (900 - 105); // fracción de la ruta donde está el adaptador
  const CICLO = 5200;
  let t = 0;

  function poner(circulo, fraccion) {
    const p = ruta.getPointAtLength(largo * fraccion);
    circulo.setAttribute('cx', p.x);
    circulo.setAttribute('cy', p.y);
  }

  function dibujar(ms) {
    // La primera orden llega hasta el core
    if (ms < 1600) {
      const f = ms / 1600;
      a.setAttribute('opacity', 1);
      a.style.fill = f > EN_ADAPTADOR ? COLOR.verde : COLOR.ambar;
      poner(a, f);
    } else {
      a.setAttribute('opacity', 0);
    }
    // La segunda (repetida) se detiene en el adaptador y regresa
    if (ms >= 350 && ms < 1250) {
      b.setAttribute('opacity', 1);
      b.style.fill = COLOR.ambar;
      poner(b, ((ms - 350) / 900) * EN_ADAPTADOR);
    } else if (ms >= 1250 && ms < 1700) {
      b.setAttribute('opacity', 1);
      b.style.fill = COLOR.gris;
      poner(b, EN_ADAPTADOR);
    } else if (ms >= 1700 && ms < 2500) {
      b.style.fill = COLOR.gris;
      poner(b, EN_ADAPTADOR * (1 - (ms - 1700) / 800));
    } else {
      b.setAttribute('opacity', 0);
    }
    nota.setAttribute('opacity', ms >= 1250 && ms < 3800 ? 1 : 0);
    adaptador.classList.toggle('alerta', ms >= 1250 && ms < 1700);
    cuenta.textContent = ms >= 1600 ? 'Débitos: 1' : 'Débitos: 0';
  }

  if (reducir) {
    dibujar(1400);
    return;
  }
  mientrasSeVe(svg, (dt) => {
    t = (t + dt * 1000) % CICLO;
    dibujar(t);
  });
}

/* ---------- Paso 7 · El teléfono que muestra la copia ---------- */
function iniciarTelefono() {
  const segundos = document.getElementById('tel-seg');
  if (!segundos) return;
  const telefono = segundos.closest('.telefono');
  if (reducir) {
    segundos.textContent = '3';
    return;
  }
  let n = 0;
  setInterval(() => {
    n = (n + 1) % 6;
    segundos.textContent = n;
    if (n === 0) {
      telefono.classList.remove('nuevo');
      void telefono.offsetWidth; // reinicia la animación
      telefono.classList.add('nuevo');
    }
  }, 1000);
}

/* ---------- Paso 8 · La sala de espera de fin de mes ---------- */
function iniciarPicos() {
  const svg = document.getElementById('picos-svg');
  if (!svg) return;
  const capa = svg.querySelector('#picos-puntos');
  const mainframe = svg.querySelector('#picos-mf');
  const txtEspera = document.getElementById('picos-espera');
  const txtModo = document.getElementById('picos-modo');
  const boton = document.getElementById('picos-rafaga');
  const NS = 'http://www.w3.org/2000/svg';
  const ORIGEN = { x: 170, y: 135 };
  const ADAPTADOR = { x: 750, y: 135 };
  const MAINFRAME = { x: 920, y: 135 };
  const LLEGADA_NORMAL = 0.6; // segundos entre pagos en un día normal
  const LLEGADA_RAFAGA = 0.06; // durante la ráfaga
  const SALIDA = 0.22; // ritmo fijo del adaptador (la cubeta de fichas)
  const MAXIMO = 102;

  const cola = [];
  const saliendo = [];
  let reloj = 0;
  let proximaLlegada = 0;
  let proximaSalida = 0;
  let rafagaHasta = -1;

  function lugar(i) {
    const columna = i % 17;
    const fila = Math.min(Math.floor(i / 17), 5);
    return { x: 605 - columna * 22, y: 92 + fila * 22 };
  }

  function crear() {
    const el = document.createElementNS(NS, 'circle');
    el.setAttribute('r', 7);
    el.style.fill = COLOR.ambar;
    capa.append(el);
    return { el, x: ORIGEN.x, y: ORIGEN.y, etapa: 0 };
  }

  function pintar(p) {
    p.el.setAttribute('cx', p.x.toFixed(1));
    p.el.setAttribute('cy', p.y.toFixed(1));
  }

  let pulso = 0;
  function latirMainframe() {
    mainframe.classList.add('pulso');
    clearTimeout(pulso);
    pulso = setTimeout(() => mainframe.classList.remove('pulso'), 120);
  }

  boton.addEventListener('click', () => { rafagaHasta = reloj + 2.5; });

  if (reducir) {
    for (let i = 0; i < 14; i++) {
      const p = crear();
      Object.assign(p, lugar(i));
      pintar(p);
    }
    txtEspera.textContent = '14';
    return;
  }

  mientrasSeVe(svg, (dt) => {
    reloj += dt;
    const enRafaga = reloj < rafagaHasta;

    // Llegan pagos: pocos en un día normal, muchos en la ráfaga
    if (reloj >= proximaLlegada) {
      if (cola.length < MAXIMO) cola.push(crear());
      const base = enRafaga ? LLEGADA_RAFAGA : LLEGADA_NORMAL;
      proximaLlegada = reloj + base * (0.6 + Math.random() * 0.8);
    }

    // Salen hacia el mainframe siempre al mismo ritmo
    if (reloj >= proximaSalida && cola.length) {
      const p = cola.shift();
      p.el.style.fill = COLOR.verde;
      saliendo.push(p);
      proximaSalida = reloj + SALIDA;
    }

    // Los que esperan se acomodan en su lugar de la fila
    const k = 1 - Math.pow(0.0009, dt);
    cola.forEach((p, i) => {
      const destino = lugar(i);
      p.x += (destino.x - p.x) * k;
      p.y += (destino.y - p.y) * k;
      pintar(p);
    });

    // Los que salen viajan al adaptador y luego al mainframe
    for (let i = saliendo.length - 1; i >= 0; i--) {
      const p = saliendo[i];
      const meta = p.etapa === 0 ? ADAPTADOR : MAINFRAME;
      const dx = meta.x - p.x;
      const dy = meta.y - p.y;
      const distancia = Math.hypot(dx, dy);
      const avance = 560 * dt;
      if (distancia <= avance) {
        p.x = meta.x;
        p.y = meta.y;
        if (p.etapa === 0) {
          p.etapa = 1;
        } else {
          p.el.remove();
          saliendo.splice(i, 1);
          latirMainframe();
          continue;
        }
      } else {
        p.x += (dx / distancia) * avance;
        p.y += (dy / distancia) * avance;
      }
      pintar(p);
    }

    txtEspera.textContent = cola.length;
    txtModo.textContent = enRafaga ? 'Ráfaga de fin de mes: llegan muchos a la vez' : 'Día normal';
    boton.disabled = enRafaga;
  });
}

/* ---------- Todo junto · la arquitectura interactiva ---------- */
const INFO = {
  clientes: { t: 'Clientes', d: 'La app móvil y la banca por internet. Desde aquí Ana paga o mira su saldo.', paso: '#paso-2', nombre: 'el paso 2' },
  borde: { t: 'Borde: CloudFront, WAF y Shield', d: 'El primer filtro. Bloquea ataques conocidos y bots, y aguanta ataques DDoS antes de que lleguen a nada.', paso: '#paso-2', nombre: 'el paso 2' },
  apigw: { t: 'API Gateway', d: 'La recepción. Revisa el token JWT de Cognito (con MFA), limita cuántas peticiones hace cada cliente y rechaza las mal formadas.', paso: '#paso-2', nombre: 'el paso 2' },
  micro: { t: 'Microservicios en EKS', d: 'Pagos (SAGA), Consultas (CQRS), Antifraude, Notificaciones, Conciliación y Tokenización. Cada uno con sus propios datos.', paso: '#paso-3', nombre: 'el paso 3' },
  kafka: { t: 'Kafka (Amazon MSK)', d: 'La columna de eventos. Guarda cada evento, lo ordena por cuenta y lo reparte a todos los servicios que lo necesitan.', paso: '#paso-4', nombre: 'el paso 4' },
  vigilancia: { t: 'Vigilancia', d: 'CloudTrail registra quién hizo qué. Security Hub revisa la configuración contra el estándar PCI DSS.', paso: '#paso-9', nombre: 'el paso 9' },
  datos: { t: 'Datos', d: 'Aurora guarda el estado de cada pago y su bandeja de salida (outbox). DynamoDB guarda la copia para consultas. S3 guarda la auditoría de la SBS, sin poder borrarse.', paso: '#paso-6', nombre: 'el paso 6' },
  adaptador: { t: 'Adaptador del core', d: 'El único que habla con el mainframe. Traduce, respeta el cupo de TPS, usa circuit breaker y viaja por Direct Connect.', paso: '#paso-8', nombre: 'el paso 8' },
  saldos: { t: 'API de saldos', d: 'Ya existe en el data center (supuesto S1). Debita o abona una cuenta.', paso: '#paso-1', nombre: 'el paso 1' },
  mainframe: { t: 'Mainframe IBM z14', d: 'Sigue siendo la fuente de verdad de los saldos. Ahora solo recibe débitos y abonos, y sus cambios vuelven a Kafka por CDC.', paso: '#paso-1', nombre: 'el paso 1' },
};

const RECORRIDO = [
  ['clientes', '1 de 11 · Ana toca «Pagar S/ 50» en la app.'],
  ['borde', '2 de 11 · El borde revisa que no sea un ataque.'],
  ['apigw', '3 de 11 · API Gateway valida su token y que no esté pidiendo de más.'],
  ['micro', '4 de 11 · El servicio de Pagos arranca la SAGA y guarda el pago en Aurora.'],
  ['kafka', '5 de 11 · Cada paso se publica como evento en Kafka.'],
  ['adaptador', '6 de 11 · El adaptador toma la orden, respetando el cupo del mainframe.'],
  ['saldos', '7 de 11 · Por Direct Connect llama a la API de saldos.'],
  ['mainframe', '8 de 11 · El mainframe debita a Ana y abona a Luis: es la fuente de verdad.'],
  ['kafka', '9 de 11 · El cambio de saldo vuelve a Kafka por CDC.'],
  ['micro', '10 de 11 · El proyector actualiza la copia y Notificaciones avisa a los dos.'],
  ['datos', '11 de 11 · La copia ya muestra el nuevo saldo y la auditoría queda en S3.'],
];

function iniciarArquitectura() {
  const svg = document.getElementById('arq-svg');
  if (!svg) return;
  const titulo = document.getElementById('arq-titulo');
  const texto = document.getElementById('arq-texto');
  const enlace = document.getElementById('arq-enlace');
  const boton = document.getElementById('arq-recorrido');
  const nodos = [...svg.querySelectorAll('[data-nodo]')];
  let temporizador = 0;

  function seleccionar(clave, detalle) {
    nodos.forEach((n) => n.classList.toggle('sel', n.dataset.nodo === clave));
    const info = INFO[clave];
    titulo.textContent = info.t;
    texto.textContent = detalle || info.d;
    enlace.href = info.paso;
    enlace.textContent = `Ver ${info.nombre} →`;
    enlace.hidden = false;
  }

  function detener() {
    clearTimeout(temporizador);
    temporizador = 0;
    boton.textContent = '▶ Seguir un pago de principio a fin';
  }

  nodos.forEach((n) => {
    n.addEventListener('click', () => { detener(); seleccionar(n.dataset.nodo); });
    n.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        detener();
        seleccionar(n.dataset.nodo);
      }
    });
  });

  boton.addEventListener('click', () => {
    if (temporizador) {
      detener();
      return;
    }
    let i = 0;
    boton.textContent = '■ Detener';
    const siguiente = () => {
      const [clave, detalle] = RECORRIDO[i];
      seleccionar(clave, detalle);
      i++;
      if (i < RECORRIDO.length) {
        temporizador = setTimeout(siguiente, reducir ? 3500 : 2600);
      } else {
        temporizador = 0;
        boton.textContent = '↺ Ver el recorrido otra vez';
      }
    };
    siguiente();
  });
}

iniciarSaga();
iniciarIdempotencia();
iniciarTelefono();
iniciarPicos();
iniciarArquitectura();
