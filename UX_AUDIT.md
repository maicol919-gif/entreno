# Entreno · Auditoría de interfaz y experiencia (4.0.54)

Revisión de la interfaz desde la perspectiva de un usuario final, 26 de diciembre de 2026. La finalidad es reducir pasos, mejorar claridad y confianza, no añadir prestaciones ni cambiar el programa de entrenamiento. Se conserva la identidad visual de Entreno, también sus variantes, unidades, registros y datos de Salud.

## Referentes y criterios

- [Hevy, registro y valores anteriores](https://www.hevyapp.com/features/track-exercises/) y [progreso por ejercicio](https://www.hevyapp.com/features/exercise-performance/): registrar primero, mostrar el contexto cuando se necesita y poder consultar series anteriores sin abandonar el flujo.
- [Strong, temporizador de descanso](https://help.strongapp.io/article/231-rest-timer): un control permanente durante el entrenamiento, con ajustes accesibles.
- [Fitbod, detalles del ejercicio](https://help.fitbod.me/hc/en-us/articles/30721437384215-How-to-Navigate-the-Exercise-Details-Screen) y [StrengthLog, inicio](https://help.strengthlog.com/help-article/the-home-screen/): contexto, historial y preparación próximos a la acción principal.
- [Apple, botones](https://developer.apple.com/design/human-interface-guidelines/buttons) y [navegación](https://developer.apple.com/design/human-interface-guidelines/tab-bars): jerarquía clara, etiquetas inequívocas y estados de interacción; se procura un mínimo práctico de 44 px en los controles más usados en el gimnasio.
- [WCAG 2.2](https://www.w3.org/TR/WCAG22/), [foco no oculto](https://www.w3.org/WAI/WCAG22/Understanding/focus-not-obscured-minimum) y [mensajes de estado](https://www.w3.org/WAI/WCAG22/Understanding/status-messages.html): contraste, foco visible, información no dependiente solo del color y confirmación de estado sin desplazar a la persona.

Son referencias de patrones documentados por sus autores, no una encuesta exhaustiva del mercado ni una certificación de accesibilidad.

## Hallazgos y resolución

| Área | Antes / riesgo | Mejora aplicada |
|---|---|---|
| Hoy | Información de planificación compite con el registro activo. | Inicio compacto, acción principal destacada; durante una sesión, avance visible y ejercicios por delante de planificación. Se conserva el acceso a la última sesión y todas las opciones. |
| Ejercicio | Icono ambiguo, datos secundarios extensos, check idéntico antes y después, RIR sin aclaración. | Botón «Cómo hacerlo» con texto, historial y calentamiento plegables, objetivo y registro destacados, estado de series visible, objetivos con unidades correctas y explicación del RIR. Botones de navegación y acciones explícitos. |
| Descanso y duración | Controles pequeños y textos poco específicos. | Ajustes de 30 s, terminar descanso, cronómetro del ejercicio; foco y tamaño táctil mejorados. No cambia persistencia ni duración del plan. |
| Guardado | Avisos repetidos y estado de red confundible con confirmación de guardado. | Se elimina ruido de red conectada; se distingue cambio local, pendiente, conflicto y guardado confirmado con acciones de recuperación. No se afirma un récord cuando falla la lectura anterior. |
| Cardio | Regreso ambiguo, avisos crudos y densidad de opciones. | Volver a la sesión, mensaje de error recuperable, estados más legibles y selector en su lugar. No cambia el protocolo. |
| Evolución | Líneas y números sin contexto de escala y exceso de texto. | Indicadores compactos, escala y fechas explícitas, valores exactos desplegables, huecos de datos identificados; navegación sin falsos ceros y detalle del cálculo muscular bajo demanda. |
| Historial | Encontrar una variante exige recorrer el catálogo; error de lectura podía parecer vacío. | Buscar por nombre/músculo/equipo, restablecer búsqueda y distinguir error de ausencia de registros. Gráficos consistentes con Evolución. |
| Biblioteca | Restablecer filtros incompleto y resultados poco claros. | Limpiar filtros, conteo visible y mensaje específico si no hay coincidencias. Se conservan las familias de variantes existentes. |
| Ajustes y acceso | Corrección avanzada de ciclo al frente y respaldo confundible con restauración; textos de acceso redundantes. | Sonidos y equipo prioritarios; corrección plegable, cambio explícito y validado; exportación JSON claramente indicada; acceso y recuperación con mensajes concretos. |
| Salud | Su integración se encuentra fuera de esta intervención. | Revisión de presentación y navegación; no cambia el reloj, fuentes, permisos, datos ni funcionamiento de Salud. |

## Alcance de las pruebas

La verificación usa cuentas y respuestas sintéticas; no registra entrenamientos reales ni accede a registros personales. Se comprueba diseño adaptable, navegación, textos accesibles, acciones, foco y errores de conexión. El uso habitual en el iPhone real sigue siendo la validación final de experiencia. Los requisitos comerciales (privacidad, soporte, infraestructura y pruebas físicas) permanecen separados de este trabajo; ver [preparación comercial](COMMERCIAL_READINESS.md).

Resultado local: 862 pruebas unitarias, compilación TypeScript/Vite y comprobaciones automáticas visuales/accesibles en anchos de 320, 390, 430 y 1280 px (73 revisiones iniciales, sin desbordamientos ni infracciones automáticas detectadas). Los recorridos sintéticos de series pendientes, progresión, guías, 3/7, cardio, las dos rutinas de pierna, exportación y actualización han pasado. Se añadió además una regresión para que fallos de guardado de agujetas o reapertura conserven la pregunta/resumen y permitan reintentar sin declarar éxito antes de confirmarlo. No equivale a certificar WCAG ni a probar todos los dispositivos físicos.
