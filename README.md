# Entreno

Registro de entrenamiento de fuerza y cardio en una web instalable (PWA), pensada para usar en el gimnasio desde el móvil. El desarrollo actual es de uso personal; una comercialización requiere completar los controles de [preparación comercial](COMMERCIAL_READINESS.md).

## Qué hace

- **Ciclo de cinco rutinas**: Pierna A, Tirón, Empuje, Pierna B y Torso. Base de tres días por semana, progresión continua sin penalizar descansos y sábado opcional. Los principales se mantienen como referencia durante el bloque; los accesorios pueden variar. El core es opcional, fuera del volumen de fuerza de pierna.
- **Registro de fuerza**: peso, unidad, repeticiones o segundos y RIR (repeticiones que quedaban en reserva). Si no lo conoces, queda sin registrar. Las referencias comparan el mismo ejercicio/variante; no equiparan máquinas distintas ni inventan cargas.
- **Guías**: animaciones 3D propias y explicación escrita de preparación, ejecución y errores en la biblioteca y entrenamiento. Sin derivar al usuario a YouTube. El catálogo inicial y las variantes disponibles dependen del equipamiento y de la cuenta.
- **Sesión**: acceso a cualquier ejercicio, descanso global y temporizador en ejercicios por tiempo; opciones manuales y sustituciones. Se conserva el historial.
- **Cardio**: caminata inclinada, carrera cuando proceda, intervalos y registro de otras modalidades; duración 10–45 minutos e intensidad seleccionable según el contexto. Una recomendación no es una obligación.
- **Evolución**: fuerza, cardio y volumen muscular estimado (1 serie directa + 0,5 indirecta relevante; [fundamentos y límites](MUSCLE_VOLUME.md)). No es una medición exacta ni se aumentan series para perseguir una cifra.
- **Gimnasio y ajustes**: equipamiento, preferencias, fotos privadas y exportación de datos de entrenamiento. Algunas preferencias, temporizadores y el radar físico se conservan solo en ese navegador; no se garantiza uso sin conexión ni restauración desde la exportación.
- **Salud**: importación manual de agregados con vista previa y autorización expresa, fuentes separadas, sin recomendaciones automáticas basadas en esas métricas; integración con Atajos de iPhone descrita en [HEALTH_IMPORT.md]. No promete sincronización nativa ni disponibilidad de todas las métricas. Instalar o actualizar la app no activa esta integración.

La aplicación ofrece registro y orientación general de actividad física; no diagnostica ni trata enfermedades, no sustituye al entrenador o profesional sanitario y no garantiza resultados. Ajusta la técnica, carga y recorrido a tu nivel; si hay dolor o una molestia importante, detén el ejercicio y consulta con un profesional cualificado.

## Desarrollo y pruebas

Requisitos: Node.js 24 LTS (o versión compatible con las restricciones `engines` de Vite/Vitest/Supabase), npm y un entorno de datos aislado. No uses cuentas ni datos reales para las pruebas. Las versiones exactas están en `package-lock.json`.

1. Prepara un proyecto Supabase de **desarrollo** vacío. `supabase/schema.sql` es el esquema base compartido con Nutrición/Vértice; después deben validarse y aplicarse en orden cronológico los archivos de `supabase/migrations/` aún no aplicados, y los despliegues de funciones que correspondan. No reejecutes el esquema base sobre producción ni apliques migraciones de datos a ciegas: prueba primero con datos ficticios, verifica RLS, claves y regresión, y prepara respaldo/plan de recuperación. Para Salud, consulta su documentación y decide el alcance antes de desplegar.
2. Crea `.env.local` con `VITE_SUPABASE_URL=https://TU-PROYECTO.supabase.co` y `VITE_SUPABASE_KEY=tu_clave_publica`. Solo una clave pública publishable/anon, **nunca** la clave de servicio ni un token privado. No incluyas este archivo en Git.
3. Ejecuta `npm ci`, `npm run dev`, `npx vitest run`, `npm run build`. Las pruebas móviles aisladas de `scripts/qa-*.cjs` usan un build con `VITE_SUPABASE_URL=https://entreno-qa.invalid VITE_SUPABASE_KEY=qa-only-anon`, Playwright y Chromium; revisa cada script para su entrada, entorno y fixture. No publiques ese build ficticio. No crear cuentas reales durante QA.
4. Para pruebas de alta y recuperación de contraseña usa Auth local o staging aislado; configura las URL de retorno permitidas. No dependas del SMTP de demostración para clientes.

## Despliegue

La PWA utiliza `base: '/entreno/'` y genera `version.json` para detectar nuevas versiones; la URL, el ámbito PWA y las rutas de los assets deben coincidir con el hosting. La publicación personal actual usa GitHub Pages; **no usar este hosting gratuito para comercializar un SaaS**, según sus [condiciones](https://docs.github.com/en/site-policy/github-terms/github-terms-for-additional-products-and-features). Antes de publicar comprueba TypeScript, unitarias, QA móvil, assets y versión pública; conserva una forma de volver al último build conocido. No cambies la base de producción ni la ubicación de datos durante este proceso.

## Código y documentación

- `src/lib/seed.ts`: catálogo y rutina de inicio; `src/lib/plan.ts`: cálculo del ciclo y prescripción; `src/lib/progression.ts`: progresión de cargas.
- `src/screens/`: Hoy, sesiones, cardio, progreso, historial, biblioteca, gimnasio, salud y ajustes.
- `src/data/guides.ts`, `src/data/animatedGuideAssets.json`, `public/exercise-guides/`: instrucciones y recursos 3D.
- `supabase/schema.sql`, `supabase/migrations/`: esquema y migraciones; preservar datos y confirmar aislamiento multiusuario.
- [CHANGELOG.md](CHANGELOG.md), [MUSCLE_VOLUME.md](MUSCLE_VOLUME.md), [HEALTH_IMPORT.md](HEALTH_IMPORT.md), [COMMERCIAL_READINESS.md](COMMERCIAL_READINESS.md).

Las apps hermanas Nutrición y Vértice comparten cuenta/proyecto. La eliminación global de una cuenta o una migración de esquema puede afectar a las tres; no debe ejecutarse desde una función aislada de Entreno.
