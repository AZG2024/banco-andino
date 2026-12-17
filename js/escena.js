// Escena 3D de la portada: las transacciones de cada canal viajan al mainframe.
import * as THREE from 'three';

// Canales que le hablan al mainframe: posición en el piso y color
const CANALES = [
  { id: 'app', color: 0xe09f3e, pos: [-3.2, 0, 1.8] },
  { id: 'web', color: 0x7fa7e0, pos: [-2.7, 0, -2.4] },
  { id: 'atm', color: 0x5cc8a1, pos: [3.2, 0, 1.8] },
  { id: 'agencias', color: 0xe07a9a, pos: [2.7, 0, -2.4] },
];

// Medidas del mainframe: tres gabinetes juntos
const ANCHO = 0.9;
const ALTO = 2.8;
const FONDO = 1.1;
const SEP = 0.96;
const LADO = SEP + ANCHO / 2; // cara lateral, donde entran las transacciones

export function iniciarEscena() {
  const contenedor = document.getElementById('hero-3d');
  const lienzo = document.getElementById('escena3d');
  if (!contenedor || !lienzo) return;
  const reducir = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  let renderer;
  try {
    renderer = new THREE.WebGLRenderer({ canvas: lienzo, antialias: true, alpha: true });
  } catch (error) {
    contenedor.classList.add('sin-3d');
    return;
  }
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  renderer.setClearColor(0x000000, 0);

  const escena = new THREE.Scene();
  escena.fog = new THREE.Fog(0x0b1529, 16, 32);
  const camara = new THREE.PerspectiveCamera(42, 1, 0.1, 100);

  escena.add(new THREE.HemisphereLight(0xd6e2f7, 0x0b1529, 1.8));
  const sol = new THREE.DirectionalLight(0xffffff, 2.4);
  sol.position.set(4, 9, 7);
  escena.add(sol);

  // Piso circular que se desvanece en los bordes (anillos y radios dibujados en una textura)
  function texturaPiso() {
    const lado = 1024;
    const centro = lado / 2;
    const lienzoPiso = document.createElement('canvas');
    lienzoPiso.width = lado;
    lienzoPiso.height = lado;
    const g = lienzoPiso.getContext('2d');
    const fondo = g.createRadialGradient(centro, centro, 0, centro, centro, centro);
    fondo.addColorStop(0, 'rgba(40, 58, 96, 0.95)');
    fondo.addColorStop(0.35, 'rgba(28, 43, 74, 0.6)');
    fondo.addColorStop(0.7, 'rgba(11, 21, 41, 0)');
    g.fillStyle = fondo;
    g.fillRect(0, 0, lado, lado);
    g.lineWidth = 2;
    for (let i = 1; i <= 4; i++) {
      g.strokeStyle = `rgba(127, 155, 194, ${0.4 * (1 - i / 5)})`;
      g.beginPath();
      g.arc(centro, centro, (i / 6) * centro, 0, Math.PI * 2);
      g.stroke();
    }
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * Math.PI * 2;
      const fx = centro + Math.cos(a) * centro * 0.7;
      const fy = centro + Math.sin(a) * centro * 0.7;
      const linea = g.createLinearGradient(centro, centro, fx, fy);
      linea.addColorStop(0, 'rgba(127, 155, 194, 0.28)');
      linea.addColorStop(1, 'rgba(127, 155, 194, 0)');
      g.strokeStyle = linea;
      g.beginPath();
      g.moveTo(centro, centro);
      g.lineTo(fx, fy);
      g.stroke();
    }
    const textura = new THREE.CanvasTexture(lienzoPiso);
    textura.colorSpace = THREE.SRGBColorSpace;
    return textura;
  }
  const piso = new THREE.Mesh(
    new THREE.CircleGeometry(6, 72),
    new THREE.MeshBasicMaterial({ map: texturaPiso(), transparent: true, depthWrite: false })
  );
  piso.rotation.x = -Math.PI / 2;
  escena.add(piso);

  // Mainframe: tres gabinetes con su panel frontal
  const matGabinete = new THREE.MeshStandardMaterial({ color: 0x1f2c47, roughness: 0.45, metalness: 0.25 });
  const matPanel = new THREE.MeshStandardMaterial({ color: 0x0e1626, roughness: 0.8 });
  const gabinetesX = [-SEP, 0, SEP];
  for (const x of gabinetesX) {
    const gabinete = new THREE.Mesh(new THREE.BoxGeometry(ANCHO, ALTO, FONDO), matGabinete);
    gabinete.position.set(x, ALTO / 2, 0);
    escena.add(gabinete);
    const panel = new THREE.Mesh(new THREE.PlaneGeometry(ANCHO * 0.8, ALTO * 0.86), matPanel);
    panel.position.set(x, ALTO / 2, FONDO / 2 + 0.003);
    escena.add(panel);
  }
  const franja = new THREE.Mesh(
    new THREE.BoxGeometry(SEP * 2 + ANCHO, 0.06, 0.02),
    new THREE.MeshBasicMaterial({ color: 0xe09f3e })
  );
  franja.position.set(0, ALTO - 0.1, FONDO / 2 + 0.02);
  escena.add(franja);

  // Lucecitas del panel: parpadean más cuando llegan transacciones
  const COLUMNAS = 5;
  const FILAS = 14;
  const totalLuces = gabinetesX.length * COLUMNAS * FILAS;
  const luces = new THREE.InstancedMesh(
    new THREE.BoxGeometry(0.09, 0.05, 0.02),
    new THREE.MeshBasicMaterial({ color: 0xffffff }),
    totalLuces
  );
  luces.frustumCulled = false;
  const COLORES_LUZ = [0xe09f3e, 0x7fa7e0, 0x26344f, 0x26344f].map((c) => new THREE.Color(c));
  const colorAlAzar = () => COLORES_LUZ[Math.floor(Math.random() * COLORES_LUZ.length)];
  const aux = new THREE.Object3D();
  let n = 0;
  for (const x of gabinetesX) {
    for (let f = 0; f < FILAS; f++) {
      for (let c = 0; c < COLUMNAS; c++) {
        aux.position.set(x - 0.26 + c * 0.13, 0.4 + f * 0.155, FONDO / 2 + 0.012);
        aux.updateMatrix();
        luces.setMatrixAt(n, aux.matrix);
        luces.setColorAt(n, colorAlAzar());
        n++;
      }
    }
  }
  escena.add(luces);

  // Base y aro de color en cada canal
  const aros = CANALES.map((canal) => {
    const base = new THREE.Mesh(
      new THREE.CylinderGeometry(0.42, 0.5, 0.18, 32),
      new THREE.MeshStandardMaterial({ color: 0x22314f, roughness: 0.6 })
    );
    base.position.set(canal.pos[0], 0.09, canal.pos[2]);
    escena.add(base);
    const aro = new THREE.Mesh(
      new THREE.TorusGeometry(0.42, 0.035, 12, 48),
      new THREE.MeshBasicMaterial({ color: canal.color })
    );
    aro.rotation.x = Math.PI / 2;
    aro.position.set(canal.pos[0], 0.2, canal.pos[2]);
    escena.add(aro);
    return aro;
  });

  // Chispas: cada una es una transacción que viaja en curva hacia el mainframe
  const N = 220;
  const chispas = new THREE.InstancedMesh(
    new THREE.SphereGeometry(0.06, 10, 8),
    new THREE.MeshBasicMaterial({ color: 0xffffff }),
    N
  );
  chispas.frustumCulled = false;
  escena.add(chispas);
  const coloresCanal = CANALES.map((c) => new THREE.Color(c.color));

  function nuevaRuta(d) {
    const [cx, , cz] = CANALES[d.canal].pos;
    const curva = d.curva;
    curva.v0.set(cx + (Math.random() - 0.5) * 0.5, 0.25, cz + (Math.random() - 0.5) * 0.5);
    curva.v2.set(Math.sign(cx) * (LADO + 0.02), 0.45 + Math.random() * 2.0, (Math.random() - 0.5) * 0.8);
    curva.v1.copy(curva.v0).lerp(curva.v2, 0.5);
    curva.v1.y += 1.4 + Math.random() * 1.4;
  }

  const chispasDatos = [];
  for (let i = 0; i < N; i++) {
    const d = {
      canal: i % CANALES.length,
      t: reducir ? Math.random() * 0.9 : Math.random() * 1.6 - 0.6,
      vel: 0.22 + Math.random() * 0.18,
      curva: new THREE.QuadraticBezierCurve3(new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3()),
    };
    nuevaRuta(d);
    chispasDatos.push(d);
    chispas.setColorAt(i, coloresCanal[d.canal]);
  }

  // Etiquetas HTML que siguen a los objetos 3D
  const etiquetas = [...contenedor.querySelectorAll('[data-ancla]')].map((el) => {
    const canal = CANALES.find((c) => c.id === el.dataset.ancla);
    const ancla = canal
      ? new THREE.Vector3(canal.pos[0], 0.8, canal.pos[2])
      : new THREE.Vector3(0, ALTO + 0.5, 0);
    return { el, ancla };
  });
  const proyectado = new THREE.Vector3();

  let ancho = 1;
  let alto = 1;
  let radio = 13.5;

  function moverEtiquetas() {
    for (const { el, ancla } of etiquetas) {
      proyectado.copy(ancla).project(camara);
      const margen = el.offsetWidth / 2 + 8;
      const x = Math.min(ancho - margen, Math.max(margen, (proyectado.x * 0.5 + 0.5) * ancho));
      const y = (-proyectado.y * 0.5 + 0.5) * alto;
      el.style.transform = `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px) translate(-50%, -100%)`;
    }
  }

  // El ratón inclina un poco la cámara
  const raton = { x: 0, y: 0 };
  const suave = { x: 0, y: 0 };
  window.addEventListener('pointermove', (e) => {
    raton.x = (e.clientX / window.innerWidth - 0.5) * 2;
    raton.y = (e.clientY / window.innerHeight - 0.5) * 2;
  }, { passive: true });

  let llegadas = 0;
  let acumuladoLuces = 0;

  function actualizar(dt, tiempo) {
    for (let i = 0; i < N; i++) {
      const d = chispasDatos[i];
      d.t += dt * d.vel;
      if (d.t >= 1) {
        d.t = -Math.random() * 0.5;
        nuevaRuta(d);
        llegadas++;
      }
      if (d.t < 0) {
        aux.position.set(0, -10, 0);
        aux.scale.setScalar(0.0001);
      } else {
        d.curva.getPoint(d.t, aux.position);
        aux.scale.setScalar(d.t > 0.92 ? (1 - d.t) / 0.08 : 1);
      }
      aux.updateMatrix();
      chispas.setMatrixAt(i, aux.matrix);
    }
    chispas.instanceMatrix.needsUpdate = true;

    acumuladoLuces += dt;
    if (acumuladoLuces > 0.08) {
      acumuladoLuces = 0;
      const cambios = 6 + Math.min(llegadas, 24);
      llegadas = 0;
      for (let k = 0; k < cambios; k++) {
        luces.setColorAt(Math.floor(Math.random() * totalLuces), colorAlAzar());
      }
      luces.instanceColor.needsUpdate = true;
    }

    aros.forEach((aro, i) => aro.scale.setScalar(1 + Math.sin(tiempo * 3 + i * 1.7) * 0.07));

    suave.x += (raton.x - suave.x) * 0.05;
    suave.y += (raton.y - suave.y) * 0.05;
    const angulo = Math.sin(tiempo * 0.12) * 0.18 + suave.x * 0.12;
    camara.position.set(Math.sin(angulo) * radio, 4.6 - suave.y * 0.5, Math.cos(angulo) * radio);
    camara.lookAt(0, 1.25, 0);
  }

  function dibujar() {
    renderer.render(escena, camara);
    moverEtiquetas();
    contenedor.classList.add('listo');
  }

  function ajustar() {
    ancho = contenedor.clientWidth || 1;
    alto = contenedor.clientHeight || 1;
    renderer.setSize(ancho, alto, false);
    camara.aspect = ancho / alto;
    camara.updateProjectionMatrix();
    radio = 13.5 / Math.min(1, camara.aspect * 1.05);
    if (reducir) {
      actualizar(0, 0);
      dibujar();
    }
  }
  new ResizeObserver(ajustar).observe(contenedor);
  ajustar();

  if (reducir) return; // quien pide menos movimiento ve la escena quieta

  // Solo se anima mientras la portada está a la vista
  let visible = true;
  new IntersectionObserver(([entrada]) => { visible = entrada.isIntersecting; }).observe(contenedor);

  let anterior = performance.now();
  let tiempo = 0;
  renderer.setAnimationLoop((ahora) => {
    const dt = Math.min((ahora - anterior) / 1000, 0.05);
    anterior = ahora;
    if (!visible) return;
    tiempo += dt;
    actualizar(dt, tiempo);
    dibujar();
  });
}
