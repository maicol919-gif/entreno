## 4.0.58 — Botón de actualización visible y acceso directo

- El botón «Actualizar ahora» se muestra siempre que hay una versión disponible. Pulsarlo vuelve a comprobar de forma segura si hay una sesión actual, series pendientes, cardio en curso o una transición activa; nunca recarga interrumpiendo el entrenamiento.
- El acceso alternativo `/entreno/demos/actualizar.html` abre el mismo build de cada publicación fuera del caché de navegación de la PWA. No limpia almacenamiento, no cierra sesión ni modifica registros.

## 4.0.57 — Actualización sin bloqueo por sesiones antiguas

- La protección de la actualización consulta sesiones abiertas de la fecha local actual. Una sesión histórica que quedó abierta ya no oculta el botón indefinidamente. Los entrenamientos de hoy, el cardio en curso, las escrituras locales pendientes, los cambios concurrentes y la conexión no confirmada siguen bloqueando la recarga. No se cierra, edita ni borra ninguna sesión histórica para desbloquear la actualización.

## 4.0.56 — Panel visual de entrenamiento

- Evolución → Progreso reúne series por día, volumen semanal equivalente con mapa muscular anterior/posterior, cardio registrado, último peso y RIR explícitamente informado. El mapa es una estimación esquemática, no un diagnóstico ni una medición de recuperación.
- Panel compacto adaptable al escritorio y al móvil; conserva las gráficas, periodos, detalle muscular, historial y opciones de registro existentes. Sin nuevas consultas de Salud, cambios en rutinas ni alteraciones de datos.

## 4.0.55 — Búsqueda del historial estable

- El botón Limpiar queda junto al campo de búsqueda, con espacio táctil propio y sin desaparecer al cambiar los resultados. La verificación usa el gesto táctil en móvil y espera la actualización real de la lista.

## 4.0.54 — Auditoría de experiencia y diseño

- Hoy y registro de series: jerarquía visual, progreso, botones claros, objetivo, RIR y temporizadores; estados de guardado y errores comprensibles.
- Evolución e historial: escalas, fechas, búsqueda, filtros y valores exactos; tarjetas más legibles y recuperación de errores.
- Ajustes y acceso: controles avanzados plegables, exportación JSON explícita y recuperación clara; no cambia el historial, el plan ni Salud. [Informe y referentes](UX_AUDIT.md).

## 4.0.53 — Auditoría de fiabilidad y calidad de producto

- Integridad de sesión: serie pendiente guardada localmente por cuenta, confirmación real del servidor, recuperación tras recarga, conflicto explícito ante cambios concurrentes, cierre de sesión protegido y doble pulsación controlada. Sin prometer funcionamiento completo offline ni edición simultánea del mismo dato. Corrección de lecturas truncadas y errores de carga.
- Seguridad: refuerzo del aislamiento de relaciones y privilegios en tablas de Entreno, validación de valores futuros sin modificar historial, esquema de instalación corregido, dependencias compatibles actualizadas. Sin claves privadas en la compilación.
- Evolución y entrenamiento: unidades de carga y segundos correctos, fechas/periodos y promedios coherentes, historial paginado, datos inválidos y recuperación tratados de forma conservadora; 33 alternativas canónicas añadidas solo a nuevas cuentas. Rutinas y referencias personales conservadas.
- Plataforma: inicio de cuenta reintentable y aislado, ajustes compartidos conservados; actualización PWA segura, iconos instalables, exportación paginada de entrenamiento que rechaza errores y anuncia su alcance; avisos de dependencias y CI sintético sin despliegue automático.
- Accesibilidad móvil: foco, nombres accesibles, estado de conexión, descanso separado por cuenta y errores de fotos; control de carga/recuperación y navegación. Sin tocar integración de Salud ni otros productos.
- [Preparación comercial](COMMERCIAL_READINESS.md): puertas de lanzamiento por resolver antes de ofrecer el producto de pago. Las mejoras técnicas no certifican cumplimiento ni disponibilidad comercial.

## 4.0.52 — Identificación y volumen muscular más precisos

- Etiquetas descriptivas para tres ejercicios: fondos asistidos (cuando el equipo y la unidad indican asistencia), aducción en máquina y giro de barra con dedos y muñecas. Conserva nombres internos, IDs, máquinas, cargas, variantes y registros; permite buscar ambos nombres y mantiene la guía original. El histórico de asistencia indica correctamente la menor ayuda registrada.
- Evolución estima trabajo directo (1) e indirecto relevante (½). Corrige el crédito femoral de hip thrust/sentadilla abierta y reconoce el aporte indirecto de prensas y sentadillas bilaterales al aductor mayor. Distingue conteos del periodo y equivalentes por semana; sin modificar rutinas ni incrementar series. [Fundamento y límites](MUSCLE_VOLUME.md).
- Se conserva la biblioteca de familias y los filtros actuales: no se fusionan variantes distintas ni se añaden ejercicios innecesarios.

## 4.0.51 — Guías 3D propias y técnica detallada

- Siete animaciones originales para completar el catálogo auditado: silla romana (piernas estiradas), prensa lineal inclinada de discos, gemelo sentado de discos, hip thrust Technogym de discos, crunch inverso, tijeras verticales tumbado y pedaleo sentado con apoyo.
- Nueva guía escrita de hip thrust Technogym, con soporte único de discos, y 49 guías refinadas: preparación, ejecución paso a paso, control, errores y unidades de registro propias de cada variante. No se altera ninguna sesión, preferencia ni historial.
- Biblioteca, pantalla de ejercicio y previsualizaciones sin accesos externos: animación 3D propia y guía escrita. Si no existe guía propia, se indica claramente sin enlaces de terceros.
- Prueba de cobertura de 114 fichas reales auditadas y seis manuales seleccionables: animación y texto, sin referencias externas.

## 4.0.50 — Guía 3D del giro de barra en polea baja

- Nueva animación original con vista general y detalle del agarre, basada en el tercer ejercicio del reel de Alaksfit (9–14 s). Se mantiene el nombre histórico y los registros. La guía distingue el giro de barra con dedos y muñecas de la pronación/supinación.

## 4.0.49

- Ajustes contextuales compactos al inicio del ejercicio, edición voluntaria y persistencia local por variante.
- Tres opciones manuales de core y guía opcional 3/7 para extensión de cuádriceps sin modificar la rutina ni el historial.
- Documentación para ampliar el atajo de Salud existente teniendo en cuenta la rotación de credenciales.

## 4.0.48

- Atajos simplificado: JSON plano de un día y recetas por métrica con límites de validación. Estado de último intento autorizado y recepción, actualización del panel, guardas de borrado y separación de fuentes. Sueño y entrenamientos siguen manuales hasta comprobar lectura y unión de intervalos.

## 4.0.47

- Panel Salud con resumen de la última fecha por métrica, evolución diaria separada por fuente y ausencias sin ceros. Preparación segura de sincronización vía Atajos de iPhone con credencial revocable y caducidad; queda pendiente la primera ejecución autorizada del iPhone.

## 4.0.46

- Reconoce exportaciones ZIP localizadas de Apple Salud (incluida exportación.xml), valida la raíz HealthData y excluye CDA clínico, rutas y archivos ambiguos. Límites de extracción y pruebas de regresión.

## 4.0.45

- Apartado Salud con importación privada y voluntaria Apple Salud ZIP/XML, vista previa local, consentimiento de métricas/fechas/fuentes, deduplicación, consulta y eliminación aislada por cuenta. Sin sincronización automática ni cambios en el historial.

## 4.0.34

- Variante voluntaria «Dos cuestas» en Cardio → Cambiar, con recuperación entre subidas y los mismos límites de intensidad, tiempo y registro de la caminata inclinada habitual.

## 4.0.33

- Permite añadir tramos conocidos a una cinta cerrada que solo tenía la duración, conservando el registro original.

## 4.0.32

- Demostraciones 3D específicas para las dos rotaciones de hombro, tres variantes manuales y el martillo sentado en su ficha original.
- Verificación de una secuencia de calentamiento por cada rutina habitual.

## 4.0.31

- La rotación automática cuenta hasta tres apariciones de un movimiento por ciclo completo aunque no sean consecutivas o cambie el equipo, conserva las preferencias de sustitución y no propone Pallof en Core guiado.

## 4.0.30

- El cierre espera a que se guarden las series y comprueba el registro confirmado. Si no puede guardar por falta de conexión, mantiene la sesión abierta para volver a intentar.

## 4.0.29

- «Rodilla al codo en banco» está disponible como variante de core de alta manual, con guía propia de técnica y fuera de la rotación automática.

## 4.0.28

- «Me molestó» se registra junto a las series con zona y momento rápido. El lado, la sensación, la intensidad y el ajuste quedan en detalles opcionales. Se conservan las molestias ya guardadas.

## 4.0.27

- «Me molestó» registra zona, lado, sensación, momento, intensidad y un ajuste opcional por separado de la nota general. Disponible en Historial y como recordatorio al volver al ejercicio.

## 4.0.26

- Curl predicador unilateral y crunch en banco declinado disponibles solo al añadirlos manualmente a una sesión, sin incorporarlos a la rotación automática.

## 4.0.25

- Calentamiento de hombros predefinido según la rutina y el primer ejercicio. Alterna al repetir y se conserva al retomar una sesión, sin añadir un menú de opciones.

## 3.95 · Objetivos claros y caminata en descarga

- El objetivo explica el siguiente paso: subir reps o peso, bajar asistencia, mantener, recuperar reserva o sumar segundos.
- En la caminata inclinada, la descarga recomienda Baja sin bloquear por sí sola el selector. Conserva los límites por piernas cargadas, molestias, partido, día de pierna e intervalos recientes.

## 3.94 · Respeta el último cambio de ejercicio

- La rotación de core no sustituye una variante elegida explícitamente. Se recuerdan también los cambios en sesiones incompletas y las variantes equivalentes del crunch con polea.

## 3.93 · Progresión en ejercicios por tiempo

- Las planchas usan los segundos registrados de la misma variante. Subida opcional de 5 s después de repetir el rendimiento; no en descarga ni con molestias.
- El tiempo sugerido no cambia las series que ya están guardadas.

## 3.92 · Nota junto a la molestia

- «Me molestó» conserva abierto el panel al elegir un motivo y permite escribir en la misma «Nota de hoy».

## 3.91 · Registro más fácil de leer

- «Última vez» resumido con detalle desplegable; las aproximaciones se pueden contraer.
- Cargas de aproximación orientativas a partir de la primera serie de trabajo.
- Se elimina «Aplicar» sin cambiar las series ya registradas ni las cargas editadas.

## 3.90 · Técnica completa y cardio ajustable

- «Cómo hacerlo» muestra la preparación, todos los pasos y los errores, igual que en la biblioteca.
- Nueva animación 3D de aperturas con dos poleas a la altura de los hombros.

- Cardio de 10 a 45 minutos en pasos de cinco: duración sugerida editable y vista previa de velocidad, inclinación y tiempo de cada tramo.

## 3.89 · Cardio recomendado y un solo bloque de core

- La caminata recomendada ajusta carga y duración al contexto. Ajusta minuto a minuto desde 10 min; el 4×4 y otras opciones están en Cambiar.
- Elige core por series o guiado. La vista muestra solo el bloque elegido y guarda sin duplicar.

## 3.88 · Cierre automático a medianoche

- Cierra la sesión activa al cambiar el día local, sin mover lo registrado. Si la app estaba cerrada o sin conexión, sincroniza al volver.
- El ciclo conserva su umbral habitual; una sesión libre sin confirmar queda incompleta.

## 3.87 · Abdomen guiado en dos vueltas

- Core guiado opcional: dos vueltas de flexión, estabilidad y oblicuos; sustituye el bloque habitual, no añade series.
- Respeta los ejercicios excluidos y conserva el historial.

## 3.86 · Movilidad fija en día de pierna

- El calentamiento de pierna incluye movilidad de tobillo y cadera con apoyo en todos los formatos, sin añadir minutos al plan.
- Las indicaciones incluyen repeticiones por lado; los movimientos siguientes siguen rotando. No cambia la aproximación de fuerza ni el historial.

## 3.85 · La carga de la cinta responde al día de pierna

- Permite Baja o Media en día de pierna sin otros límites, con velocidad y pendiente acordes.
- Explica el límite activo y deja el 4×4 completo solo para carga Alta; si deja de encajar, muestra una caminata más corta.
- Mantiene las restricciones por molestias, partido, descarga y piernas cargadas.

## 3.84

- Cinco variantes del reel de Apex en Antebrazo, con guía propia. Sin nuevas series automáticas ni cambios al historial.

## 3.83

- Evolución compara el mismo ejercicio sin seleccionar gimnasio ni máquina, también con registros anteriores. Los ajustes del equipo siguen como notas opcionales y el historial no cambia.

## 3.82

- Evolución compara primeras series de trabajo con variante, carga y RIR comparables. Los ajustes de máquina seleccionados se vinculan a las series nuevas en el dispositivo; no se atribuyen máquinas a los registros anteriores. El gráfico sigue mostrando el historial sin declarar comparables todas las sesiones.

## 3.81

- Evolución compara las tres últimas semanas completas cuando hay registros suficientes. Señala hasta dos grupos con volumen bajo persistente; sugiere reasignar dos series solo si otro grupo del mismo bloque tiene margen. No cambia el plan guardado ni el historial.

## 3.80

- La biblioteca agrupa fichas equivalentes. Las variantes de equipo o agarre conservan su propia técnica y siguen disponibles en «Cambiar» cuando son compatibles. No se toca el historial.
- El objetivo de masa muscular separa el volumen de sesiones cerradas de las series hechas y pendientes en la rutina iniciada.

## 3.79

- «Cambiar» conserva el ejercicio sustituido como alternativa. Recupera solo los cambios antiguos con evidencia y deja la plancha inclinada fuera de la rotación inicial.

## 3.78

- Mancuernas como primera opción de flexión y extensión de muñeca; la polea queda disponible como alternativa.
- Los planes nuevos asignan un hueco por movimiento equivalente, conservando preferencias, variantes útiles e historial.

## 3.77 · Objetivo semanal de masa muscular

- Evolución compara el volumen con 12 series equivalentes por grupo muscular (directa: 1, indirecta: ½), sin prescribir series extra.

## 3.76 · Equipo y fotos en Ajustes

- La barra queda en Hoy, Evolución y Ajustes. Fotos y disponibilidad se conservan en Ajustes → Equipo y fotos.

## 3.75 · Repeticiones en Tu constancia

- El icono de cada rutina muestra ×2, ×3 o más dentro de ese ciclo, sin sumar días distintos.

## 3.74 · Solo Smith

- Rutina opcional de cuerpo completo con series normales y registro individual, sin avanzar el ciclo habitual.

## 3.73 · Core guiado

- Bloque opcional con cuenta atrás, cambios de lado, pausa y enlace de música; sustituye al core previsto al guardarlo.
- El historial distingue bloques guiados de series de fuerza y del cardio.

## 3.72 · Core con más variedad

- Si dos entrenos seguidos repitieron el mismo core, cambia un movimiento cuando hay una alternativa adecuada.
- La guía de abductora aclara la postura recta y la inclinación leve opcional.

## 3.71 · Hombros y muñeca sin duplicados

- Cuenta las laterales con pausa y la máquina inversa como alternativas del mismo movimiento. Conserva la variante preferida.
- Aclara la ejecución y progresión en las guías de laterales, pájaros y muñeca.

## 3.70 · Antebrazo y trapecio en las rutinas

- En las rutinas de torso, el antebrazo cuenta como fuerza. Alterna flexión y extensión de muñeca según la variante y busca el mismo movimiento en otro equipo antes de cambiarlo.
- Las rutinas de espalda y torso combinado incluyen un encogimiento cuando no hay trabajo directo de trapecio. En sesiones cortas se ajustan las series al tiempo, sin depender de un bloque extra.
- Las rutinas guardadas, ejercicios descartados y cargas no se reescriben.

## 3.69 · Cardio en cinta según esfuerzo y piernas

- Caminata continua e intervalos: cargas baja, media y alta con cambios en velocidad o pendiente; piernas frescas, normales o cargadas afectan la vista previa y el reloj.
- El 4×4 completo sigue siendo de 38 min y carga alta; los planes de 10, 15 y 20 min son distintos. Los bloques fuertes arrancan al 10 % con piernas frescas o 8 % con piernas normales, orientados por esfuerzo relativo.
- Fútbol conserva sus fases, pero la recuperación, las piernas y los intervalos recientes ajustan las opciones disponibles. No se modifican sesiones ya guardadas.

## 3.68 · Ajustes de máquina

- Los ajustes se ven por máquina, sin desplegable. «Editar» permite corregir el nombre o la posición en el mismo formulario, sin duplicar registros ni sobrescribir otra máquina.

## 3.67 · Alternativas y cambio de lado

- «Cambiar ejercicio» agrupa nombres equivalentes, conserva equipos realmente distintos y no ofrece duplicados de otros ejercicios del plan. No modifica sesiones guardadas ni historial.
- Los ejercicios a un lado por vez muestran el descanso de transición de 15 segundos; alternar dentro de una serie o usar dos manos no añade una pausa.

## 3.66 · Menos ejercicios repetidos

- Las rutinas nuevas evitan proponer dos variantes casi iguales en la misma sesión. Se mantiene la favorita si está entre las candidatas; si no, se respeta la primera de la rotación.
- No se borran ejercicios del catálogo ni se reescriben sesiones, cambios manuales guardados o historial.

## 3.65 · Ajustes por máquina, carga y calentamiento

- Guarda ajustes de asiento, banco y polea por máquina y ejercicio, en el dispositivo. Un solo equipo aparece directamente; con varios puedes elegir. Conserva el ajuste anterior sin asignarlo automáticamente.
- «Última vez» conserva pesos, repeticiones y RIR por serie. Se explica cuándo conviene mantener la carga en vez de dar un salto grande en la máquina.
- «Nota de hoy» más sencilla y una sola guía de calentamiento abierta a la vez.
- El plan de 105 min no recorta series ni descansos para ajustar excesos pequeños. El cardio vuelve a pedir que la pantalla siga encendida al regresar a la app; no promete alertas con el teléfono bloqueado.

## 3.64 · Corregir cardio y variar accesorios

- Historial permite corregir el tipo y los minutos de un cardio guardado en una sesión completada. Conserva series, sesión y constancia; no crea otro registro.
- Sentadilla goblet sin banco disponible como alternativa a la versión con banco. No cambia rutinas guardadas.
- El core favorece patrones distintos y rota variantes ya realizadas, respetando disponibilidad y ejercicios evitados.

## 3.63 · Tres guías de máquinas

- Gemelo en prensa Matrix: plataforma fija, asiento deslizante y recorrido desde el tobillo.
- Extensión unilateral: pierna libre en apoyo, rodillo visible y vuelta más lenta.
- Crunch en máquina: agarres altos y antebrazos apoyados, con pausa y regreso controlado.
- Sin cambios de rutinas, sesiones ni historial.

## 3.62 · Cardio de 10, 15 o 20 minutos

- Duraciones cortas visibles en resistencia, caminata, intervalos y registro de otra máquina.
- Los intervalos breves son variantes independientes; el 4×4 completo sigue siendo de 38 min.
- Cuesta corta sin correr; el reloj utiliza exactamente los tramos de la vista previa.

## 3.61 · Valoración y cambio de lado

- Valoración y molestias debajo del registro, sin pasar por el menú.
- En ejercicios unilaterales compatibles, aviso al cambiar de lado y descanso de serie tras completar ambos. Una sola serie en el historial.

## 3.60 · Superseries para sesiones cortas

- Opción de alternar dos accesorios compatibles en rutinas cortas, con descanso después de la pareja. Compatible con «Probar sin guardar»; las series sobrantes mantienen su descanso usual.

## 3.59
- Cierre de cardio: esfuerzo y molestia, sin frase al final. Comprobación opcional durante el cardio guiado que la usa para progresar.

## 3.58
- Cardio 4×4: explica junto al botón por qué no arranca y permite probar el reloj sin guardar, incluso en un día de pierna.

## 3.57
- Cardio: intervalos en cinta caminando, 4×2 de inicio o 4×4 completo, sin modificar la caminata habitual.

## 3.56

- Guías revisadas para press plano, press inclinado convencional y crunch de agarres altos.
- Demostraciones en bucle y con texto para los 28 movimientos del calentamiento, solo al abrir «Cómo hacerlo».
- Sin cambios en entrenos guardados, progresión, temporizadores ni datos.

## 3.55 · Cardio con un tiempo claro

- El botón «Del plan» muestra los minutos previstos. El temporizador separa el tiempo de este tramo del tiempo total del cardio.
- Si un entreno antiguo tiene un límite fijo y queda menos tiempo, el guiado actualiza primero la vista previa; no arranca con una duración distinta sin avisar.
- Si eliges más minutos que el protocolo base de resistencia, el extra es una caminata suave, sin alargar los intervalos rápidos ni el enfriamiento.

## 3.51 · Calentamiento y aproximación

- El calentamiento dinámico cambia al repetir una rutina y se guarda con la sesión.
- Cada movimiento tiene instrucciones dentro de Entreno. La caminata no es obligatoria.
- La aproximación y sus pausas cuentan dentro de Fuerza, no como series de trabajo.

## 3.50 · Duración sugerida

- Sugerido calcula una duración a partir de la rutina y las sesiones recientes.
- Duraciones manuales: 45, 60, 90, 105 y 120 minutos.
- El antebrazo cuenta dentro de Fuerza cuando está programado; ya no hay casilla de agarre.

## 3.49 · Duración objetivo

- El tiempo elegido guía toda la sesión sin interrumpirla al cumplirse.
- Las rutinas largas suman ejercicios complementarios sin alargar los descansos ni el cardio.
- El cardio guiado respeta la duración mostrada en la vista previa.

## 3.48 · Peso sugerido

- Usa repeticiones y RIR; si el ejercicio no es reciente, compara el progreso registrado en variantes equivalentes durante los últimos siete días.
- El motivo queda detrás de ⓘ. La subida se aplica solo al aceptarla y no altera ninguna serie completada.

## 3.47

- Catálogo base: 80 guías animadas en bucle, con revisiones de ritmo y técnica.
- Curl en polea a dos manos: 3/7 opcional; las series normales siguen por defecto.

## 3.46 · Cardio, core y descanso

- Cardio ajustado al tiempo disponible, con confirmación cuando cambia y registro del tiempo real.
- Core sin movimientos duplicados, agarre opcional y cierre que conserva solo lo registrado.
- El temporizador de descanso se pone al día al volver a la app. El aviso con iPhone bloqueado queda pendiente de prueba física.
- Cinco guías nuevas: crunch en máquina, jalón neutro, plancha frontal y dos variantes de Pallof.

## 3.45 · Última vez por rutina

- El selector muestra la fecha relativa de la última sesión completada de cada rutina. No cambia Inicio, la constancia ni el historial.

## 3.44 · Guías animadas

- 18 guías animadas nativas en bucle, en la sesión y la biblioteca, asignadas por variante y conservando la guía escrita.
- Vista de la máquina de referencia en los ejercicios donde el equipo puede variar.

## 3.43 · Revisar antes de cerrar

- La campana permite ver las series y el cardio registrados antes de cerrar una sesión anterior.
- Cerrar conserva los datos y la fecha originales; el plan no rellena registros que faltan.

## 3.41 · Flujo completo de entrenamiento

- Rutinas A/B semanales, orden por prioridad e intercalado cuando no hay solapamiento.
- Tiempo total con descansos, core, agarre opcional y cardio al final.
- Peso orientativo con referencia comparable y «Más tarde» solo antes de la primera serie.
- Guardado de cardio por identificador estable, sin duplicados al reintentar.

# Historial de versiones

## 3.40 · 2026-12-04
- Hoy concentra el plan en una tarjeta y permite elegir una rutina o descanso sin seleccionar un día de la semana.
- Tu constancia muestra las rutinas completadas en orden con iconos; las repeticiones se guardan sin duplicar el progreso.

## 3.39 · 2026-12-04
- En Hoy, una campana muestra el número de sesiones pendientes. La bandeja se abre al tocarla y cada notificación tiene su propio detalle y confirmación de cierre.

## 3.38 · 2026-12-04
- Cambia el color de acento cada lunes del calendario local, independientemente de los ciclos de entrenamiento.

## 3.37 · 2026-12-04
- Desde Hoy, permite cerrar sesiones anteriores que ya tienen series guardadas sin volver a iniciar el entrenamiento.
- Explica la recomendación de carga cuando se probó una mayor sin completar el rango con la reserva prevista.

## 3.35 · 2026-11-26
- Refuerza el resumen de sesión inspirado en dashboards de actividad: dona de series con leyenda proporcional compacta y selección por ejercicio.

## 3.34 · 2026-11-26
- Quita la columna izquierda vacía de la tarjeta de cierre y mueve el indicador de completado a una esquina, ampliando el resumen a todo el ancho.

## 3.33 · 2026-11-26
- Simplifica el resumen móvil con un gráfico circular interactivo que distribuye las series por ejercicio y muestra el total en el centro.
- Reorganiza el espacio lateral y reduce la información inicial; comparación y detalles quedan compactos o plegados.

## 3.32 · 2026-11-26
- Rediseña el resumen de fin de sesión para móvil: portada narrativa, recorrido táctil por ejercicios y comparación visual con controles grandes.
- Prioriza la lectura rápida; deja las series completas en detalles desplegables.

## 3.31 · 2026-11-26
- Rediseña el resumen al terminar el entreno con métricas visuales, marcas personales y una gráfica interactiva que compara carga o repeticiones de cada ejercicio frente a su última sesión.
- Explica el cambio con datos registrados y deja las series completas en un desplegable.

## 3.30 · 2026-11-26
- Rediseña el reloj de descanso como una tarjeta compacta centrada, con jerarquía clara para el tiempo y controles adaptados a pantallas estrechas.
- Corrige la cascada de estilos para mantener el reloj separado de la navegación inferior.

## 3.29 · 2026-11-24
- El descanso permanece fijo en la parte inferior de la pantalla, por encima de la navegación y separado del contenido editable.
- Corrige la carga de la animación del jalón dentro de la PWA, evitando que el fallback de navegación abra la pantalla Hoy.
- Permite editar cargas decimales sin que el punto/coma desaparezca mientras se escribe.
- Mejora la jerarquía visual entre el registro anterior, la aproximación y el objetivo de hoy; la aproximación se despliega solo al pedir sus cargas.
- Simplifica la nota del ejercicio a un campo libre; conserva las categorías históricas internamente.

## 3.28 · 2026-11-24
- Evolución permite comparar ventanas de 7, 30 y 90 días, con días entrenados, series efectivas y promedio semanal.
- Las barras de volumen muscular se pueden desplegar para ver qué ejercicios las componen; la comparación usa un promedio semanal del periodo elegido.
- Añade una gráfica interactiva por ejercicio para carga, repeticiones o RIR, y una tendencia visual del peso corporal.
- El cardio muestra sesiones, minutos por día/semana y desglose por actividad; distingue ausencia de registros de errores de carga y reconoce los tipos históricos HIIT/LISS.

## 3.27 · 2026-11-24
- Añade una biblioteca filtrable de ejercicios por nombre, músculo y equipo disponible, con guías, videos y la animación interactiva existente del jalón neutro.
- El historial por ejercicio ofrece gráficas recientes de carga, repeticiones y RIR.
- Al terminar una sesión, muestra las series registradas y compara carga/repeticiones con el historial del mismo ejercicio para destacar mejoras comprobables.

## 3.26 · 2026-11-24
- Integra la animación interactiva del jalón al pecho con agarre neutro en la pantalla del ejercicio, con retorno directo al registro de series.

## 3.25 · 2026-11-24
- La pantalla Hoy muestra la fecha del último entrenamiento con series registradas, los días transcurridos y si esa sesión quedó incompleta.
- La fecha aporta contexto; no modifica automáticamente cargas, ciclo ni progresión.

## 3.24 · 2026-11-24
- Simplifica la elección de cardio con dos objetivos claros: resistencia para fútbol o caminata inclinada personal.
- La caminata personal también pregunta cómo están las piernas; con piernas cargadas aplica una versión suave (máximo 5 km/h y 2 % de inclinación).
- Avisa que el cardio en días de pierna es opcional y que el protocolo con pico de 14 % suma un esfuerzo alto a las piernas.

Formato: `mayor.menor`. **Menor** (2.1, 2.2…) para mejoras y correcciones; **mayor** (3.0…) para cambios grandes en la forma de usar la app.
Para publicar una versión: sube `version` en `package.json`, añade una entrada aquí y vuelve a compilar. La versión se ve en Ajustes → Versión de la app.

## 3.21 · 2026-11-19
- El cardio empieza preguntando por la intención: resistencia respiratoria guiada o caminata inclinada/trabajo continuo.
- La caminata inclinada conserva los 30 min del protocolo compartido y permite ampliarlo hasta 45 min con tramos continuos de menor inclinación.
- En la revisión de caminatas personalizadas, el test de habla queda disponible como registro opcional y no modifica la progresión de la cinta.

## 3.20 · 2026-11-19
- Los tiempos disponibles se presentan explícitamente como límites máximos, con el margen libre cuando el plan termina antes.
- En días con cardio opcional, la estimación sin límite separa el tiempo de pesas del cardio opcional, en lugar de afirmar que ya está incluido.

## 3.19 · 2026-11-19
- El cardio ofrece tres rutas: plan guiado, caminata inclinada personal de 30 min y otra máquina/actividad.
- La caminata personal guía los siete tramos compartidos, registra su protocolo en el historial y no altera la progresión automática de la cinta.
- El cardio queda asociado a la fecha de la sesión. El resumen del ciclo muestra la fecha más reciente de cada día repetido sin contar ese día dos veces.
- La sesión del 18/11 queda completa con la primera serie de Press de hombros máquina y el cardio personalizado registrado.

## 3.18 · 2026-11-19
- Rediseño visual completo: nueva portada de entrenamiento, progreso del ciclo animado, métricas rápidas, navegación con iconos y una identidad gráfica más marcada.
- Mejoras de interacción y respuesta táctil, además de acceso renovado y soporte para movimiento reducido.
- No cambia la rutina ni modifica los registros de entrenamiento.

## 3.17 · 2026-11-19
- Nueva interfaz reorganizada y mejor uso en móvil; las vistas de progreso e historial quedan juntas.
- Se conserva el historial existente y se muestran los entrenamientos incompletos sin contarlos en el ciclo ni en la progresión.
- Añadidos recuperación de acceso, notas personales por tipo y descanso opcional por ejercicio (las dos últimas opciones requieren la migración de Supabase incluida).
- Simplificados los ajustes y el registro de cardio.

## 3.16 · 2026-10-27
- **La app aprovecha todo el tiempo que marcas:** si el tiempo sobra, lo usa en este orden: 1) descanso de 3 min en los 3 ejercicios principales, 2) series de aproximación (guía, no se registran) en los primeros principales, 3) caminata suave extra tras el cardio (o cardio recomendado en días de piernas), 4) una serie extra en los principales (no en días de piernas, máx. 4). Nunca pasa del tiempo marcado. Si el tiempo no alcanza, recorta como antes.

## 3.15 · 2026-10-26
- **Superar 10 km/h, con reglas:** el último bloque duro sube +0,5 km/h (hasta 11,0) cuando llevas 3 sesiones duras completas seguidas, sin molestia, con la recuperación ya en el mínimo (30 s) y el test de habla en "entera" o "en dos". Cada subida exige volver a acumular 3 sesiones a la nueva velocidad. Si el habla no pasa de la mitad, baja 0,5 km/h. Las sesiones cortas no cuentan para subir.

## 3.14 · 2026-10-26
- **Cardio según tu tiempo:** en Cardio siempre se pregunta "¿Cuánto tiempo tienes para el cardio?" (mínimo 10 min, o completo). Si tienes menos que el cardio completo de tu nivel, la app arma una versión corta: mismo calentamiento progresivo y enfriamiento, menos bloques y a las velocidades más altas (nunca más de 10 km/h). El test de habla se hace igual.
- Una sesión corta cuenta como cardio hecho. Solo puede bajar la exigencia (si el habla no pasó de la mitad); para subirla se usa tu última sesión completa.

## 3.13 · 2026-10-26
- **Aviso del test de habla en el cardio guiado:** 20 s antes aparece "Prepárate"; en el momento aparece un cartel amarillo abajo con la frase pasando, cuenta atrás, vibración y pitidos. Intervalos: últimos 15 s de la última recuperación. Media: último minuto del último bloque.
- **Rotación:** Crunch abdominal máquina entra como opción de abdomen (Día 2 bloque B, Día 4 bloque C) y Press de hombros máquina en Día 3 bloque B (en lugar de encogimientos).

## 3.12 · 2026-10-25
- **Corregido:** un doble toque en "Empezar sesión" podía crear dos sesiones iguales y la pantalla mostraba la vacía (como si no hubiera nada marcado). Ahora solo se crea una.

## 3.11 · 2026-10-21
- Catálogo: Press de hombros máquina y Crunch abdominal máquina (Matrix), con guía y referencia de peso. Aparecen como reemplazos posibles.

## 3.10 · 2026-10-21
- **Gimnasio sin tareas:** ya no hay que marcar máquinas; se asume que hay todo. En cada ejercicio, "No hay esta máquina" lo marca como no disponible y propone reemplazos. En Gimnasio solo se listan las que no hay (con "Ya la hay" para deshacer).
- **Fotos:** se quita "Copiar enlace"; las fotos se borran cuando se usan para actualizar el catálogo.

## 3.9 · 2026-10-20
- **Solo estrellas:** se quita "Me incomodó". 1 estrella = no me gustó nada, 2 = casi no, 3 = normal, 4 = me gustó, 5 = me encantó. Con 1 o 2 estrellas, la próxima vez la app propone reemplazos.

## 3.8 · 2026-10-19
- **Valoración del ejercicio en una sola tarjeta:** estrellas y "Me incomodó" juntas, sin texto de más.

## 3.7 · 2026-10-19
- **Días ya hechos en el ciclo:** al tocar un día con ✓, arriba dice "Hecho el 17/10 · 14 series" y el botón pasa a "Repetir este día" (repetir no cuenta doble).
- Si hay dos sesiones el mismo día, se muestra la del día seleccionado.

## 3.6 · 2026-10-19
- **Corregido:** el ✓ de la sesión de hoy en los 5 días del ciclo ya no depende del día que tengas seleccionado.

## 3.5 · 2026-10-19
- **Corregido:** al ver otro día distinto al de la sesión de hoy, aparecían el cardio de hoy y las marcas como hechas. Ahora la sesión de hoy solo se ve en su propio día.
- **Cambiar de día con la sesión en curso pide confirmación** (ya no cambia con solo tocar otro día). Si no confirmas, sigues con tu sesión.

## 3.4 · 2026-10-19
- **Cardio en otra máquina:** en Cardio, el enlace "¿Cinta ocupada?" permite registrar bicicleta, elíptica u otra máquina por minutos, test de habla y esfuerzo. Cuenta como cardio de la sesión y no cambia el nivel ni la fase de la cinta. Una molestia anotada ahí sí activa la pausa; una sesión sin molestia no la levanta.

## 3.3 · 2026-10-19
- **Cambiar de día con la sesión en curso:** si empezaste el día equivocado, ahora puedes tocar otro día (o usar el selector) y la sesión pasa a ese día. Antes quedaba bloqueado.

## 3.2 · 2026-10-18
- **Rotación de ejercicios cada 3 ciclos (bloques A → B → C → A…).** Los 3 ejercicios principales de cada día no cambian; los accesorios (remo, hombro posterior, tríceps, bíceps, gemelo, abdomen…) rotan entre 3 opciones. El bloque A es tu rutina de siempre. En Hoy ves el bloque actual y en qué ciclo cambia.
- Si una opción del bloque está marcada como no disponible en Gimnasio, se usa la del bloque A en ese hueco.
- 19 ejercicios nuevos con guía (Remo Hammer, Pec deck inverso, Face pull, Zancada Smith, Gemelo en prensa/Smith, Plancha, Abductor, Aperturas en polea…) y referencia de peso desde un ejercicio parecido.

## 3.1 · 2026-10-18
- **Tiempo disponible:** en Hoy eliges cuánto tiempo tienes (60–120 min, normalmente 90). La app incluye el cardio y recorta de lo menos importante: primero series de los últimos ejercicios (nunca menos de 2), luego omite los últimos; los 3 principales se respetan.
- **Molestia con gravedad** (leve / moderada / fuerte) en cardio: una molestia leve que desaparece al calentar no bloquea el nivel dura; moderada o fuerte sí.
- **Piernas:** la pregunta de cómo están las piernas solo aparece en días de piernas.
- **Puntuación con estrellas** en cada ejercicio (opcional) y media visible; servirá para rotar ejercicios cada 3 ciclos.
- **Ejercicios nuevos:** Sentadilla Perfect Squat, Glute Trainer y Curl predicador con barra Z, con guía y referencia de peso desde un ejercicio parecido.

## 3.0 · 2026-10-18
- **Ciclos más claros:** un ciclo se completa al hacer los 5 días de la rutina en cualquier orden (un día repetido no cuenta doble). En Hoy ves los 5 días del ciclo con ✓ y la fecha en que hiciste cada uno. El día que se propone es el primer día pendiente después del último que entrenaste.
- **Terminar sesión avisa qué falta** (series y cardio) y deja "Terminar igual" o "Seguir entrenando".
- **Corregida la marca ✓ que a veces no quedaba guardada** si cambiabas de pantalla enseguida. Ahora se guarda al tocar y los reintentos siguen aunque cambies de ejercicio.
- **Cardio:** la pregunta de partido pasa a "Sin partido cerca / Partido hoy / Partido mañana" (hoy o mañana: solo nivel suave).
- **Cardio, calentamiento:** en el nivel media (y en la fase 3 del nivel dura) el calentamiento va 5-6-7-8 km/h y luego 1 min de recuperación antes del primer bloque, para que no termine a la misma velocidad que el bloque. La duración total no cambia.
- **Botón "El video o la explicación no coinciden"** en cada ejercicio, para que avises y se corrija.
- **Fotos del gimnasio:** subir una foto ya no pide nota ni nombres de máquinas.

## 2.9 · 2026-10-18
- Cardio: pregunta "¿Tienes partido pronto?" (sin partido / mañana / pasado mañana). Con partido mañana el tope es nivel suave; pasado mañana, hasta media.
- Pausa por molestia corregida: tras una molestia no se ofrece el nivel dura y la duración no sube de fase hasta registrar 2 sesiones seguidas sin molestia (en cualquier nivel). Antes el bloqueo no se levantaba solo.

## 2.8 · 2026-10-17
- **Comida y Cuerpo se mudaron a su propia app, Nutrición** (https://maicol919-gif.github.io/nutricion/), con la misma cuenta y los mismos datos. Entreno vuelve a ser solo entrenamiento: así un cambio en la alimentación no puede afectar a tu sesión.
- La pestaña Gimnasio vuelve a la barra, como antes de la 2.6.
- El peso corporal sigue visible en Progreso.

## 2.7 · 2026-10-17
- **Las recetas son plantillas:** al registrar una comida ves cada ingrediente con su cantidad (en gramos o medida casera), puedes cambiarla, quitar ingredientes, añadir otros y reescalar las raciones. Los totales se recalculan al instante.
- **Guardar como mi receta:** una comida modificada se puede guardar como receta propia.
- **Repetir una comida reciente** con tus mismas cantidades, en un toque.
- **Foto ahora, detalles después:** una foto de la comida (2 toques) crea una comida "por completar" que no cuenta en los totales hasta que indicas qué llevaba, con la foto a la vista. También puedes añadir foto a cualquier comida.
- **Editar** una comida ya registrada (ingredientes, cantidades, nota, foto).
- Las fotos de comidas son privadas, como las del gimnasio.

## 2.6 · 2026-10-16
- Pestaña **Comida** con tres vistas: **Mi día**, **Recetas** y **Alimentos**.
- **Mi día:** barras de proteína y calorías contra tu meta, lo que te falta, carbohidratos y grasa, comidas agrupadas (desayuno, comida, merienda, cena) y navegación por días para completar olvidos.
- **Añadir comida** en pocos toques: recetas con filtro de tiempo (≤ 5, 10, 15 min), alimentos con cantidad en gramos o en medidas caseras (cucharadas, huevos, latas), recientes y registro rápido (calorías y proteína). Nota opcional en cada comida.
- **Recetas:** 16 recetas iniciales de Mercadona con ingredientes en gramos y medidas caseras, pasos cortos y calorías, proteína, carbohidratos y grasa por ración.
- **Alimentos:** 40 alimentos con valores por 100 g, editables con la etiqueta de tu marca. Lo ya registrado no cambia si luego editas un alimento.
- Mi gimnasio pasa a Ajustes para dejar espacio en la barra de pestañas.

## 2.5 · 2026-10-16
- Pestaña **Cuerpo**: registra peso y cintura (juntos o por separado, con fecha), con media de 7 días, variación contra la semana anterior y gráficas.
- Cintura/altura con zona (meta < 0,5) y centímetros que faltan para la meta; aviso si llevas 7 días o más sin medirla.
- Veredicto del ritmo de pérdida de peso según la media semanal (muy rápido, correcto, lento o sube).
- Metas diarias en la app: altura, calorías y proteína (base del futuro módulo de alimentación).
- El peso corporal pasa de Progreso a Cuerpo.

## 2.4 · 2026-10-14
- Cardio en tres niveles según cómo sientas las piernas: dura (frescas), media (normales) y suave (cargadas). En días de pierna el tope es media.
- Duraciones que crecen por fase del ciclo (semanas 1-2, 3-4 y 5-6; la descarga vuelve a la fase 1): dura 20 → 25 → 30 min, media 25 → 28 → 30 min, suave 30 → 35 → 40 min. Los bloques duros crecen en tiempo, no en velocidad.
- Nivel media nuevo: 3 bloques continuos a ~8,5 km/h; la velocidad se ajusta ±0,5 km/h con el test de habla del último bloque.
- Cardio guiado rediseñado: inclinación a la izquierda y velocidad a la derecha (como la máquina), lista completa de tramos con el actual resaltado, tiempo total restante y marcas de bloque en la barra de progreso.
- Alerta luminosa (parpadeo de color) en cada cambio de tramo, además del pitido.
- Progreso muestra los cardios de los últimos 7 días por nivel.

## 2.3 · 2026-10-14
- La pantalla no se apaga durante toda la sesión de entreno (antes solo durante el cardio guiado).
- RIR simplificado: 0, 1, 2 y 3+ (se quitan 4 y 5).
- Se quita la casilla "Piernas cargadas" del cardio: ya se decide con la pregunta de cómo sientes las piernas.

## 2.2 · 2026-10-08
- La app comprueba la versión al abrirse y cada vez que vuelves a ella: si hay una nueva, pide actualizar de inmediato, sin esperar a que el navegador la descargue en segundo plano.

## 2.1 · 2026-10-08
- Fotos del gimnasio: sube fotos privadas (con nota y máquinas que reconoces) desde la pestaña Gimnasio y copia un enlace temporal para compartirlas.
- Cuando hay una versión nueva, la app pide actualizar antes de continuar (sin recargarse sola).
- Agujetas con palabras ("Nada" a "No puedo caminar"), para no confundir dolor con bienestar.
- El cardio ya no se guarda dos veces con un doble toque.

## 2.0 · 2026-10-07
- Cardio: pregunta "¿cómo sientes las piernas hoy?" antes de empezar y propone intervalos o caminata suave.
- Protocolo de intervalos de 20 min como base y escala de esfuerzo con palabras.
- El cardio guiado se reabre solo y sigue contando si la página se recarga.
- Cierre de ciclo con resumen al terminar el Día 5.
- Botón "Me incomodó" con motivo y reemplazos sugeridos del mismo músculo.
- Las actualizaciones ya no recargan la app solas: aparece un aviso y actualizas tú.

## 1.3 · 2026-10-02
- Rutina por número de día (el siguiente al último entrenado) y recordatorio del día pendiente.
- Cardio en cinta guiado con test de habla y progresión de una variable por sesión.
- Cardio más suave si ayer fue pierna o hay agujetas altas.
- Volumen y cardio en ventana móvil de 7 días.

## 1.2 · 2026-10-01
- Carga base automática desde el historial (doble progresión).
- Contador de descanso global siempre visible; botón "Siguiente ejercicio".
- Se detiene el descanso al terminar la sesión; versión visible en Ajustes y botón de actualización.

## 1.1 · 2026-10-01
- Guía de técnica por ejercicio y videos incrustados.
- Pestaña Progreso: series por músculo, estancados y peso corporal.
- Guardado con reintento si se pierde la señal.

## 1.0 · 2026-10-01
- Primera versión: rutina de 5 días, registro por serie con RIR, "Última vez", historial, agujetas y descarga.

## 3.52 · Modo de prueba

- Prueba el plan elegido por fases, sin guardar sesiones, series, notas ni cardio.
