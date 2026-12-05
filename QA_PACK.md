# Pack de cierre · QA privada
Estado: en desarrollo. La 3.45 pública no se sustituye hasta cerrar cobertura, validar en iPhone y aprobar la publicación. Rutinas manuales, Apple Watch, recordatorios nuevos y coach están explícitamente fuera del alcance.

## Validación reproducible
- `npm run build` compila. En QA se usan `VITE_SUPABASE_URL=https://entreno-qa.invalid` y `VITE_SUPABASE_KEY=qa-only-anon`. Nunca publicar ese build ni inyectar datos de producción.
- `npx vitest run` cubre reglas de cardio, core, descanso, guías, cierre y progreso.
- `scripts/qa-pack.cjs` prueba la UI real con Chromium de 390 × 844 y una API de ejercicio simulada. Abrir Vite en localhost:4179 con las variables de QA; ejecutar `node scripts/qa-pack.cjs` desde el mismo entorno con Playwright instalado. Se pueden indicar `PLAYWRIGHT_MODULE` y `QA_CHROMIUM_MODULE` si la instalación de prueba está fuera del repositorio. La cuenta, los horarios y las series del guion son ficticios.
- Recorrido probado: igualdad 105/120 sin relleno, exclusión y agarre optativo, registro de serie, Más tarde oculto tras guardar, recuperación del descanso al volver a la página, previa de cardio 13:00 que pide confirmar al bajar a 12:00, guardado de segundos trabajados, cierre incompleto que conserva la serie, y calistenia que guarda icono sin llenar otra plaza.
- Verificación de catálogo: `python scripts/guide-coverage.py`. No cuentan una guía escrita, una máquina incompatible ni un clip de otro agarre.

## Validación física antes de cerrar
1. iPhone con la app abierta: una sesión normal y una prueba de cardio con reloj real; comparar previa, guía y guardado.
2. Antes de guardar una serie, probar Más tarde; después verificar que ya no aparece. Probar Cambiar y Me molesta sin mover ni duplicar series.
3. Bloquear el iPhone 15 s durante el descanso y volver; repetir pasando el final. El tiempo y el aviso visual deben recuperar su estado. Sonido o vibración con el iPhone bloqueado no se prometen desde la web.
4. Guardar una sesión interrumpida y completar una libre; revisar que las series y el historial de prueba se conservan y no suman otra plaza del ciclo.
