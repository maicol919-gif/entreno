# Entreno 3.43 · Revisar y cerrar

- La campana conserva el aviso de sesión anterior. «Revisar y cerrar» consulta solo las series marcadas como hechas y el cardio guardado de esa sesión, no los datos del plan ni del ejercicio anterior.
- Si no se puede leer alguna de las dos fuentes, se permite reintentar sin cerrar. «Confirmar cierre» solo está disponible con una lectura válida y al menos una serie. Se reutiliza el guardado existente, con comprobación de duplicados y transición de estado condicionada: no modifica series, cardio ni fecha del entreno.
- Verificado con 148 pruebas de Vitest, compilación TypeScript/Vite y una prueba en Chromium con pantalla móvil y una API totalmente simulada. La prueba cubrió fallo de lectura, reintento, repeticiones/carga/tiempo, cardio presente y ausente, y la preservación de registros y fecha tras cerrar.
- No hay migración ni se usaron datos o credenciales reales en las pruebas.
