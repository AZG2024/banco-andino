# BancoAndino · Proyecto final de Arquitectura de Software

Página animada que explica el caso **BancoAndino S.A.**: un banco con un mainframe de 40 años que necesita lanzar pagos digitales 24/7.

- **Parte 1 · El problema** (lista): el banco, cómo funciona hoy, el techo de 500 TPS, lo que duele y el reto.
- **Parte 2 · La solución** (próximamente): la arquitectura de microservicios con SAGA, CQRS y Kafka, animada paso a paso.

## Cómo está hecho

HTML, CSS y JavaScript, sin compilar nada. La escena 3D de la portada usa [Three.js](https://threejs.org) r170, que va copiado en `vendor/`.

```
index.html          la página
css/estilos.css     los estilos
js/main.js          contadores, medidor de TPS y animaciones al hacer scroll
js/escena.js        la escena 3D del mainframe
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
