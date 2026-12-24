# Probar Crónicas desde el móvil con GitHub Codespaces

No necesitas tener el ordenador encendido. Codespaces ejecuta el proyecto en una máquina Linux en la nube y el navegador del móvil muestra la aplicación.

## Requisitos
- Acceso al repositorio de GitHub.
- Disponibilidad/cuota de GitHub Codespaces en tu cuenta.
- Abrir GitHub desde Chrome en el móvil (mejor en modo escritorio para crear el Codespace).

## Crear el entorno
1. Abre https://github.com/danieldats/DND-dados
2. Cambia a la rama `feat/vtt-foundation`.
3. Pulsa **Code** → **Codespaces** → **Create codespace on feat/vtt-foundation**.
4. Espera a que termine la configuración inicial; `.devcontainer/devcontainer.json` instala dependencias y reenvía los puertos 5173 y 3001.
5. Abre un terminal y ejecuta `npm run server`.
6. En un segundo terminal ejecuta `npm run dev -- --host 0.0.0.0`.
7. Abre la pestaña **Ports** y pulsa el enlace del puerto **5173**. Se abrirá la VTT en el navegador del móvil.

El puerto 3001 es el servidor Socket.IO y debe permanecer activo. Los puertos se configuran como privados; no los hagas públicos para una prueba personal.

## Verificar antes de probar
En un tercer terminal:
```bash
npm test
npm run build
```
También se ha añadido un workflow de GitHub Actions que ejecutará ambas comprobaciones al subir cambios o actualizar la pull request.

## Apagar el entorno
Cuando termines, vuelve a la página de Codespaces y detén el Codespace para no consumir horas de uso en segundo plano.

## Limitaciones de esta versión
Es una demo técnica, no una mesa pública: la sincronización aún usa memoria temporal, no hay cuentas ni permisos reales de DM/jugador y las plantillas geométricas de áreas son provisionales. El modo móvil está pensado para inspeccionar y probar; la edición de código resulta más cómoda en un ordenador.
