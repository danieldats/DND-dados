# Crónicas — D&D Virtual Tabletop

Aplicación VTT en desarrollo para D&D 5e 2014 y 2024. Esta rama establece la primera base visual y de arquitectura sin sustituir el historial de `main`.

## Requisitos
- Node.js 20+
- npm

## Desarrollo
```bash
npm install
npm run dev
```
En otra terminal, para eventos compartidos:
```bash
npm run server
```
Vite reenvía `/socket.io` al servidor local en `http://localhost:3001`.

## Funcionalidad inicial
- Tablero táctico de 20 × 14 casillas.
- Fichas seleccionables y movimiento por casilla.
- Áreas de efecto colocables manualmente.
- Plantillas iniciales de áreas para Bola de fuego, Cono de frío y Relámpago.
- Panel de personaje con características y tiradas básicas.
- Selector de reglas 2014/2024 y registro de eventos.
- Primer modelo de dominio de personaje: identidad, progresión, características, combate, competencias, recursos, condiciones, rasgos, equipo, ataques, conjuros y notas.
- Funciones puras para modificadores, competencia, habilidades, daño, curación y condiciones.

## Arquitectura
- `src/engine`: motor de fórmulas, dados y resolución de acciones (portado como módulo independiente, con RNG inyectable).
- `src/rulesets/2014.js` y `src/rulesets/2024.js`: reglas aisladas por edición.
- `src/character`: modelo de dominio de la ficha, validación y operaciones de combate; independiente de la UI.
- `src/battlemap`: siguiente módulo a extraer para tablero, tokens, medidas y geometría de áreas.
- `src/multiplayer`: siguiente módulo a extraer para sincronización, salas y eventos.
- `server.js`: salas y primera resolución autoritativa de tiradas mediante `node:crypto`.

## Decisiones importantes
- El personaje declara explícitamente su edición de reglas.
- El contenido homebrew puede ser exclusivo de una edición o compartido si se marca compatible.
- El DM podrá colocar áreas manualmente o generarlas desde acciones/conjuros.
- El servidor resuelve las tiradas de prueba con aleatoriedad criptográfica; el cliente no envía totales.
- Se reutilizarán conceptos y sintaxis del motor de `fichas-rol`, pero no su implementación de ficha.

## Comprobaciones
- `npm test`: ejecuta pruebas nativas de Node para el motor de fórmulas y el modelo de personaje.
- `npm run build`: genera la compilación de producción.

## Estado
Prototipo inicial. El modelo de personaje ya existe como módulo independiente, pero todavía no está conectado al formulario visual. Las tiradas d20 de prueba se resuelven en el servidor con aleatoriedad criptográfica. La autorización de roles, validación completa de eventos, persistencia, geometría real de áreas y pruebas automatizadas ejecutadas siguen pendientes; no debe considerarse aún una mesa de producción.
