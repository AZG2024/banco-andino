# BancoAndino · Proyecto final de Arquitectura de Software

Página animada que explica el caso **BancoAndino S.A.**: un banco con un mainframe de 40 años que necesita lanzar pagos digitales 24/7.

- **Resumen en 1 minuto** (`index.html`): el problema y la solución en dos recuadros, con los 4 requisitos del enunciado.
- **Parte 1 · El problema** (`problema.html`): el banco, cómo funciona hoy, el techo de 500 TPS, lo que duele y el reto.
- **Parte 2 · La solución** (`solucion.html`): la arquitectura en 9 pasos (conexión, puerta de entrada, microservicios, Kafka, SAGA, no cobrar dos veces, CQRS, picos y fallas, seguridad), el mapa completo interactivo, la hoja de ruta y las decisiones.

## Cómo está hecho

HTML, CSS y JavaScript, sin compilar nada. La escena 3D de la portada usa [Three.js](https://threejs.org) r170, que va copiado en `vendor/`.

```
index.html          resumen: problema y solución en una pantalla
problema.html       Parte 1: el problema
solucion.html       Parte 2: la solución
css/estilos.css     estilos comunes
css/solucion.css    estilos de la Parte 2
css/minimo.css      estilos del resumen
js/main.js          contadores, medidor de TPS y animaciones al hacer scroll
js/escena.js        la escena 3D del mainframe (Parte 1)
js/solucion.js      SAGA, idempotencia, ráfaga de fin de mes y mapa interactivo (Parte 2)
vendor/             Three.js (licencia MIT)
```

## Verla en tu computadora

Hace falta un servidor local, porque los módulos de JavaScript no cargan al abrir el archivo con doble clic:

```bash
python3 -m http.server 8000
```

Luego abre http://localhost:8000

## Publicarla en Vercel

1. En vercel.com: **Add New → Project** e importa este repositorio.
2. En *Framework Preset* elige **Other**. No hace falta *Build Command*.
3. Pulsa **Deploy**. Cada `git push` a `main` vuelve a publicar la página sola.

> Caso de estudio académico. Las cifras de hora punta, fin de mes y app nueva son estimaciones a partir de los datos del caso.
