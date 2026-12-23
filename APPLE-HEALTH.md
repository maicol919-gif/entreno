# Apple Salud · Entreno (primera integración experimental)

## Alcance
Galaxy Watch 5 Pro → Merge → Apple Salud → exportación autorizada desde un puente iOS → Supabase → Entreno, sección Evolución / Salud, desde iPhone o PC. La PWA no tiene acceso nativo a HealthKit.
El puente inicial es compatible con Health Auto Export (JSON v2), que puede requerir pago para automatizaciones. No se ha adquirido ninguna suscripción. Alternativa: importación manual de JSON v2. La beta nativa `beta/iphone` permanece intacta: requiere compilación, firma y una prueba real de HealthKit para sustituir el puente. No se alteran las recomendaciones ni el historial de fuerza/cardio.

## Activación
1. Aplicar `supabase/migrations/20261223_private_apple_health.sql` únicamente en un proyecto de pruebas primero. Revisar roles, RLS y funciones; ejecutar pruebas de autorización y repetición. Usar contraseña de cuenta, clave pública del proyecto (nunca service_role).
2. Compilar la app web y verificar la vista Evolución → Salud sin datos, con datos ficticios y con la migración ausente. Publicar solo tras prueba satisfactoria del backend.
3. En iPhone, abrir Entreno y crear un enlace privado. Abrir la configuración de métricas y entrenamientos con Health Auto Export; revisar y autorizar exclusivamente pasos, energía activa, pulso, pulso en reposo, HRV y sueño, y V2 workouts sin rutas ni metadatos de entrenamiento detallados. Configurar resumen diario y unidades sin localizar; seleccionar fuente Merge para métricas del reloj cuando esté disponible. Confirmar el nombre de cada métrica según la app.
4. Ejecutar una primera sincronización con el dispositivo desbloqueado. Comprobar la fecha, la fuente y los valores en Apple Salud y Entreno. Si no hay datos, comprobar los permisos y registros de ambas apps. Activar la automatización solo tras verificar. El sistema decide cuándo ejecutar en segundo plano, no se garantiza la frecuencia.
5. El enlace permite **solo enviar** las métricas admitidas. La clave aleatoria se guarda en el servidor únicamente como digest; cada nueva vinculación revoca la anterior. La revocación no borra los datos, el borrado se puede realizar mediante la cuenta autenticada en las tablas propias. No compartir los enlaces ni guardarlos en el repositorio.
6. Repetir el envío y comprobar que no aparecen duplicados. Se conservan fuentes diferentes por separado, sin sumar rangos solapados; los entrenamientos se identifican por ID externo. Comparar especialmente el resumen nocturno y los pasos si hay varias fuentes. No considerar ausencia de datos como cero.

## Referencias de implementación
- https://developer.apple.com/documentation/xcode/configuring-healthkit-access
- https://help.healthyapps.dev/en/health-auto-export/automations/rest-api/
- https://help.healthyapps.dev/en/health-auto-export/automations/deep-link/
- https://help.healthyapps.dev/en/health-auto-export/export-format/health-metrics/
- https://help.healthyapps.dev/en/health-auto-export/export-format/workouts/
- https://docs.postgrest.org/en/v11/references/api/stored_procedures.html

## Aceptación antes de publicar
- Con cuenta A, crear enlace, importar únicamente datos de prueba, repetir y revocar.
- Sin enlace o con enlace revocado, el envío falla; ningún usuario anónimo puede consultar una tabla.
- Con cuenta B, no se puede ver ni borrar ningún registro de A. No hay acceso a hashes mediante API.
- Comparar fecha (zona Europa/Madrid), fuente y valores con el iPhone; verificar un día con varias fuentes y un día sin datos.
- Probar que los entrenamientos diarios, cierre, descansos y cardio de Entreno siguen funcionando.
- Verificar despliegue actual de GitHub Pages separado de la rama de código fuente.

## Verificación local de esta rama
- 6 pruebas Vitest de la integración y comprobación TypeScript del módulo pasaron.
- `node scripts/qa-apple-health.mjs` (requiere instalar temporalmente `@electric-sql/pglite`) validó la migración en PostgreSQL embebido, credencial revocable, RLS de dos cuentas ficticias, repetición de imports y rechazo de agrupación no diaria.
- Pendiente: ejecutar la migración en el entorno real autorizado, revisar el acceso a PostgREST mediante HTTPS, compilación completa y prueba física del puente en iPhone. No desplegar sin estos controles.
