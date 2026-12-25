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

## 4.0.48 · Activación simplificada

El Atajo puede enviar un objeto plano de un día: day (fecha local yyyy-MM-dd de ayer) y steps (número). La API transforma ese cuerpo al formato v1 canónico y conserva todas las validaciones anteriores de propietario, fecha, alcance, límites y deduplicación. Los otros campos planos permitidos son resting_heart_rate, average_heart_rate, active_energy_kcal, exercise_minutes, sleep_minutes y workout_count; se omiten cuando no se obtiene una medida válida. Cada campo debe ser numérico, no un texto. No se acepta source ni user_id, ni el envío de muestras crudas o identificadores.

El piloto todavía requiere creación en iPhone, permiso de Salud por tipo, selección de fuente Merge y comprobación con el valor manual de la misma fecha. Ordenar las muestras y no enviar indicadores acumulativos si sus intervalos se solapan o atraviesan medianoche. Para pulso y reposo se dispone de recetas por muestra (no equivalentes a una media ponderada del día), energía y ejercicio por fuente única. El sueño requiere unión de intervalos dormidos y comprobación de cruce de fecha; la lectura específica de Workout no está demostrada. Por eso sueño y entrenamientos quedan en ZIP/XML y no se autoriza su envío desde la interfaz de Atajos todavía. Los demás tipos requieren prueba en dispositivo antes de su activación efectiva.

Se muestra último intento autorizado y última recepción confirmada sin exponer claves ni valores, y se vuelve a cargar el panel al comprobar conexión. Las respuestas HTTP erróneas se interpretan en la guía. Se bloquea el borrado de Salud mientras una credencial activa podría repoblar datos. No se altera el historial de fuerza ni cardio.

Referencias: https://support.apple.com/es-es/108779 (prioridad de fuentes); https://developer.apple.com/documentation/healthkit/hkstatistics (estadísticas); https://developer.apple.com/documentation/healthkit/hkcategoryvaluesleepanalysis (sueño).

## Ampliar el atajo de pasos ya instalado (iPhone)
No borres Entreno Salud ni la automatización que ya funciona. No cambies la configuración de pasos hasta verificar las nuevas métricas.

1. Duplica el atajo Entreno Salud como prueba. Conserva la fecha de ayer, filtro origen Merge y cálculo de pasos. Antes de enviar nada, verifica las nuevas métricas con Mostrar resultado.
2. En el duplicado, añade búsqueda de energía activa (kcal): suma intervalos válidos sin solapamientos ni cruces de medianoche. Para frecuencia cardíaca (lpm), media aritmética de las muestras del día, eliminando duplicados exactos. Ambas de Merge, ayer; omite la métrica si no hay muestras. No combines fuentes.
3. Solo cuando los cálculos coincidan con Salud, en Entreno → Salud → Sincronización automática marca Pasos, Energía activa y Frecuencia cardiaca. Crea una nueva credencial **solo entonces**. El servicio revoca la anterior automáticamente; conserva la configuración del atajo original, no su credencial revocada.
4. En el POST existente pega la nueva credencial y envía un solo diccionario JSON plano por fecha local con `day`, `steps`, `active_energy_kcal` y `average_heart_rate`. Incluye solo los valores verificados y presentes. Ejecuta el duplicado manualmente y verifica el campo accepted y las cifras en Salud de Entreno.
5. Tras una recepción correcta cambia solo la acción Ejecutar atajo en la automatización existente al duplicado. Si la prueba falla, pega la nueva credencial (incluye pasos) en el atajo original para recuperar la recepción de pasos sin cambiar la automatización.

No habilites sueño, pulso en reposo, minutos o entrenamientos hasta verificar cada tipo de muestra y su origen real en el iPhone. No compartas la credencial.
