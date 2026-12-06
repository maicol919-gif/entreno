# Entreno · Cobertura del pack de guías 3D

Inventario de nombres del catálogo base y de la migración de rotación. No incluye los ejercicios personalizados de la cuenta. Las equivalencias solo se enumeran si son exactas para el equipo, agarre y ejecución del vídeo. Para actualizar el recuento: `python scripts/guide-coverage.py`.

## Integrado en la rama de trabajo (no publicado)

Se incorporó **Crunch abdominal máquina**, revisión visual del vídeo de máquina con almohadilla delante del pecho. Es un clip distinto del crunch en suelo y del crunch de rodillas en polea. Ambas copias de trabajo del crunch en máquina eran byte por byte idénticas. Los demás MP4 históricos eran versiones previas, duplicados o montajes de ejercicios que ya tenían su clip.

Se convirtió la lámina original de **Jalón al pecho agarre neutro** en un clip nativo continuo en bucle. Se revisaron 14 fotogramas distribuidos por la repetición para comprobar cable, agarre y apoyos. Conserva su propia guía técnica, sin reutilizar el vídeo de jalón prono. La demo específica de poses permanece como recurso de respaldo. La imagen de hip thrust que muestra el Nautilus no se reutiliza para Smith ni para máquinas de geometría distinta. No se asignará una animación de «Fondos libres» hasta resolver si el registro corresponde a fondos libres o asistidos; el catálogo declara equipo asistido.

También se produjeron clips de **Pallof press de pie**, **Pallof press con pausa** y **Plancha frontal** a partir de las dos poses 3D propias que ya mostraba la app. Cada uno tiene un vídeo distinto: repetición continua, pausa visible en extensión (1,8 s en la demo), y posición isométrica sostenida; sin reutilizar el vídeo para plancha inclinada. Se revisó la anatomía en posiciones intermedias, incluido cable, manos, alineación y apoyos.

## Criterio de aceptación para cada vídeo pendiente

- Revisar inicio, punto de mayor esfuerzo y fin, incluyendo pies/asiento/banco/apoyos donde correspondan. Verificar contacto continuo de manos y accesorio, orientación de muñecas, una o dos extremidades, recorrido y que la carga se mueva en coherencia con la máquina.
- Si el modelo de máquina no coincide con el de Maycol, etiquetar la referencia cuando la ejecución sea equivalente; si cambia agarre, postura o mecanismo, crear un clip exacto distinto. No confundir polea con libre, neutro con prono ni bilateral con unilateral.
- Revisar repetición completa sin saltos ni apoyos que floten. Exportar H.264 sin audio, MP4 con faststart, póster WebP, reproducción en bucle al tocar. No anticipar la descarga del vídeo ni habilitar reproducción automática.
- Prioridad: variantes A/B de empuje ya usadas; core (sin sugerir dead bug a Maycol); luego espalda/brazos y tren inferior. El catálogo conserva dead bug para consulta, pero debe quedar fuera de sus sugerencias de rutina.
- Si falta vídeo adecuado, mantener la guía escrita actual; no presentarla como cobertura animada. No requiere migraciones ni toca el historial.

## Ampliación privada posterior a 3.46

- **Extensión tríceps con cuerda**: vídeo original bilateral; punto superior, final y nueve fases intermedias revisados. La cuerda tiene dos extremos y el clip no sustituye al movimiento unilateral con asa.
- **Elevación lateral mancuernas**: guía bilateral de pie; recorrido, muñecas y apoyos revisados en once fases. No reutiliza la variante unilateral con polea.
- **Press plano con mancuernas**: guía propia en banco horizontal. Segunda versión con cabeza, espalda alta y glúteos en apoyo; primera versión descartada.
- **Peso muerto rumano con mancuernas**: guía propia con dos mancuernas, pies estables y bisagra de cadera. Once fases revisadas; no se reutiliza el vídeo con barra.
- **Remo pecho en banco mancuernas**: guía propia bocarriba descartada y reemplazada por un remo boca abajo con el pecho apoyado, dos mancuernas y agarre neutro.
- **Curl martillo alterno de pie**: una repetición derecha y luego una izquierda; brazos en agarre neutro y sin levantar simultáneamente.
- La producción de la tanda se registra en `../entreno_animation_next/README.md`. El conteo de abajo es de la rama de trabajo y no equivale a todo lo publicado.

## Estado del catálogo

78 clips propios, 80/80 nombres del catálogo base, 0 sin vídeo exacto.
