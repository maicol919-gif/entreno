# Entreno 3.42 · paquete local

- El reloj del cardio guiado, su vista previa y lo guardado usan los mismos tramos. La sesión completa reserva calentamiento, fuerza, core, descansos y cardio.
- Sustituir solo cambia la sesión actual. Las series anteriores se mantienen y las no realizadas no pasan al historial.
- En Historial se separan preferencia y exclusión de una variante. La exclusión es reversible.
- Sesión libre genera estaciones con el material seleccionado; al confirmar el final, se registra el estilo con su icono, separado de un hueco de fuerza.
- Los recursos 3D locales son propios. La secuencia alterna dos poses; no se presenta como un vídeo de movimiento continuo. Las variantes sin recurso propio usan la guía o vídeo existente, si se dispone de ellos.

Publicación: no realizada. La nueva migración se ha probado únicamente en una base local. Antes de promover a producción, revisar el cambio de esquema por separado y comprobar el flujo en Safari/iPhone real.

Verificaciones: compilación 3.42; 145 pruebas automatizadas; ejecución con navegador Chromium de ancho móvil y datos ficticios (híbrido completado con icono, pausa, core, guía, sustitución y tramos de cardio); SQL aplicado dos veces en base de prueba y revisado con dos usuarios aislados.
