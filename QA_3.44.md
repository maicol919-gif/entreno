# Entreno 3.44 · Remo sentado en polea baja

- Una repetición de 4 s, con el aspecto aprobado, disponible al pulsar «Cómo hacerlo» en la sesión o al abrir la ficha en la biblioteca. Controles nativos, sin reproducción automática, ligera (153 KiB) y sin interfaz incrustada.
- Se comparte entre los tres nombres compatibles del remo sentado a dos manos en polea baja; no se asigna a remo unilateral, Hammer o jalón. Si falla la carga, quedan la imagen y las indicaciones preparadas y se puede reintentar.
- 150 pruebas de Vitest; compilación TypeScript/Vite y comprobación con el ancho móvil en Chrome headless, sobre la aplicación compilada con API ficticia. Se vio reproducción real en biblioteca y sesión, prueba de fallo y reintento, ocultación al cerrar, ausencia de peticiones del vídeo antes de abrir una ficha y ninguna escritura a la API de prueba. H.264 validado con decodificación completa.
- Sin migraciones ni cambios a datos de sesiones. No probado en Safari físico. No publicado.
