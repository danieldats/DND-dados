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
El cliente conecta con `http://localhost:3001` por defecto. Se puede cambiar mediante `VITE_SOCKET_URL`.

## Funcionalidad inicial
- Tablero táctico de 20 × 14 casillas.
- Fichas seleccionables y movimiento por casilla.
- Áreas de efecto colocables manualmente.
- Plantillas iniciales de áreas para Bola de fuego, Cono de frío y Relámpago.
- Panel de personaje con características y tiradas básicas.
- Selector de reglas 2014/2024 y registro de eventos.

## Arquitectura objetivo
- `src/engine`: motor de fórmulas, dados y resolución de acciones (portado como módulo independiente, con RNG inyectable).
- `src/rulesets/2014` y `src/rulesets/2024`: reglas aisladas por edición.
- `src/characters`: fichas completas, independientes del motor de acciones.
- `src/battlemap`: tablero, tokens, medidas, plantillas y áreas.
- `src/multiplayer`: sincronización, salas y eventos.
- `server.js`: salas y primera resolución autoritativa de tiradas mediante `node:crypto`.

## Decisiones importantes
- El personaje declara explícitamente su edición de reglas.
- El contenido homebrew puede ser exclusivo de una edición o compartido si se marca compatible.
- El DM puede colocar áreas manualmente o generarlas desde acciones/conjuros.
- El servidor deberá resolver las tiradas definitivas y emitir resultados auditables; el cliente no será autoridad de aleatoriedad.
- Se reutilizarán conceptos y sintaxis del motor de `fichas-rol`, pero no su implementación de ficha.

## Estado
Prototipo inicial. Las tiradas d20 de prueba ya se resuelven en el servidor con aleatoriedad criptográfica. La autorización de roles, validación completa de eventos, persistencia, pruebas automatizadas y ficha completa siguen pendientes; no debe considerarse aún una mesa de producción.