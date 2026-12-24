# Salud · 4.0.45

Galaxy Watch → Merge → Apple Salud → Entreno. La PWA no tiene acceso nativo a HealthKit. El flujo inicial es manual y gratuito: exportar todos los datos de Salud desde el perfil de la app iOS a Archivos, abrir Entreno > Salud, seleccionar métricas y fechas, elegir ZIP/XML, preparar vista previa local, seleccionar las fuentes y consentir el guardado. No se sube el archivo, las rutas, notas médicas, metadatos de dispositivo ni otros datos de salud. RLS de propietario; métricas agregadas separadas del historial de fuerza/cardio. Las filas coincidentes por usuario/día/métrica/fuente se actualizan sin duplicarse. Debe usarse un export completo, no un archivo parcial. Fuentes independientes, pulso medio de muestras y sueño por fecha local. Registros acumulativos ambiguos por solapamiento se omiten con aviso. Límite archivo 48 MB, XML descomprimido 80 MB. No se cambia automáticamente carga, intensidad ni entrenamiento según estas métricas.

La sincronización automática necesita acceso autorizado a Salud desde iPhone (Atajos o HealthKit nativo). No existe esa autorización ni una app nativa compilada/firmada/prueba en este desarrollo; esta versión no promete sincronización en segundo plano. No crear un webhook anónimo ni almacenar un token de Supabase persistente en Atajos; una siguiente fase requerirá un método de autenticación revocable, consentimiento de métricas y prueba con el dispositivo.

Fuente: https://support.apple.com/es-es/guide/iphone/iph5ede58c3d/ios

## 4.0.47 · Panel y piloto de Atajos

El panel muestra por fuente las últimas métricas disponibles y una gráfica diaria sin rellenar ausencias como cero. Una fuente nueva nunca se suma a la anterior.

Hay un endpoint de sincronización de escritura exclusiva y una autorización revocable de 90 días. El código se genera aleatoriamente en el navegador (256 bits), se muestra una sola vez y solo se conserva su SHA-256 en un esquema privado, asociado al propietario y al conjunto de métricas autorizado. La función no acepta user_id, fuente ni fechas arbitrarias: datos de hasta siete días cerrados, cuerpo <=16 KiB, rangos validados, max 20 intentos/día y 30 segundos entre intentos. No guarda datos sintéticos en producción. La fuente de Atajos queda separada de una importación manual.

La interfaz permite copiar la credencial después de autorización, ver la última recepción y revocar. La automatización no está activada al publicar: requiere crear o importar el atajo en iPhone, autorizar Salud y comprobar el piloto. La creación/firmado/compartición de atajos desde iOS/macOS no puede sustituirse por un código sin firma en Windows/Linux. Salud puede ser inaccesible en un iPhone bloqueado; una ejecución al abrir Merge/Salud puede ser más práctica que un horario fijo. No enviar ceros si faltan muestras ni combinar fuentes.

Fuentes oficiales: https://support.apple.com/guide/shortcuts/intro-to-find-and-filter-actions-apd3c845e881/ios ;
https://support.apple.com/guide/shortcuts/apd58d46713f/ios ;
https://support.apple.com/guide/shortcuts/add-automations-apdfbdbd7123/ios ;
https://developer.apple.com/documentation/healthkit/hkerror/errordatabaseinaccessible ;
https://support.apple.com/guide/shortcuts-mac/apd455c82f02/mac .

Prueba local SQL: `node scripts/qa-health-sync-sql.mjs`.
