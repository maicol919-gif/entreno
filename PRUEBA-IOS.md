# Entreno Beta · iPhone

Prototipo privado de la versión 3.48. Usa la interfaz y lógica actuales de React. El proyecto iOS incluye los recursos de Entreno en la propia app; no abre Safari ni carga el sitio publicado. No se publicó esta rama ni se usó el historial de Maycol.

## Preparar una prueba en Mac

1. Instalar Node 22 o posterior y una versión de Xcode compatible con Capacitor 8. Ejecutar `npm ci`.
2. Configurar `VITE_SUPABASE_URL` y `VITE_SUPABASE_KEY` para un proyecto **de pruebas**, nunca una clave de servicio. Usar una cuenta desechable y las migraciones de `supabase/`.
3. Ejecutar `npm run sync:ios` y `npx cap open ios`. En Xcode elegir el equipo de firma, seleccionar un iPhone y ejecutar `Entreno Beta`.
4. Guardar una serie ficticia con señal, cerrar y volver a abrir. Luego permitir notificaciones, iniciar un descanso breve y bloquear el iPhone. Verificar el aviso; repetir con «+30» y «Saltar», comprobando que desaparezca el aviso anterior. Verificar primero con notificaciones habilitadas y sin modo de concentración.
5. Cortar la conexión durante una sesión, apuntar una serie, cerrar por completo y volver a abrir sin señal. **Hoy no se acepta este caso**: la cola de series no sincronizadas vive en memoria y la carga inicial depende de la red. No usar esta beta en un entrenamiento real hasta corregir y verificar ese recorrido.

## Pruebas automatizadas

`npx vitest run` comprueba el código y simula la programación, sustitución y cancelación de avisos. No prueba que un iPhone físico muestre o reproduzca la alerta. `scripts/qa-curl37-ui.cjs` usa exclusivamente un servicio simulado; con `ENTRENO_IOS_PROBE=1` comprueba también qué ocurre cuando las peticiones fallan y se cierra antes de sincronizar. El montaje de Xcode no sustituye la firma ni la prueba física.

## Compilación automatizada para el iPhone (beta aislada)

La rama `beta/iphone` activa una compilación sin firmar para iPhone físico (arm64).
La beta automatizada abre sin cuenta y usa datos de prueba que se conservan en el dispositivo;
no llama al servidor real ni se sincroniza con el historial web. No distribuye en App Store.
Para instalar el IPA se debe firmar en un flujo autorizado de Apple; con AltStore Classic
la cuenta de Apple se introduce personalmente en AltServer, nunca en el chat ni en el repositorio.
