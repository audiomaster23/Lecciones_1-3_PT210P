# PT210P Study Deck

Aplicacion web estatica para estudiar preguntas verificadas del quiz PT210P de Pro Tools.

## Publicacion en GitHub Pages

Este proyecto puede publicarse desde la raiz del repositorio con GitHub Pages:

1. Subir estos archivos al repositorio:
   - `index.html`
   - `styles.css`
   - `app.js`
   - `qc-data.js`
   - `transcripcion_quizizz_qc.csv`
   - `qc-report.json`
   - `.nojekyll`
2. En GitHub: `Settings` -> `Pages`.
3. En `Build and deployment`, elegir `Deploy from a branch`.
4. Elegir la rama principal y carpeta `/root`.
5. Abrir la URL que GitHub Pages genere.

## Alcance de datos

La app carga solo filas marcadas como `OK` en `transcripcion_quizizz_qc.csv` y excluye cualquier fila con texto pendiente, no visible o dudoso. El respaldo `qc-data.js` permite abrir la app aun cuando el navegador bloquee la lectura directa del CSV desde `file://`.

Estado actual del QC:

- Filas totales: 116
- Filas OK: 112
- Tarjetas activas: 111
- Filas incompletas: 4

Las filas incompletas son:

- `51/58`
- `intento2 2/58`
- `intento2 3/58`
- `intento2 4/58`

## Fuentes locales

- `quizziz.mov`
- `transcripcion_quizizz_qc.csv`
- `qc-report.json`
