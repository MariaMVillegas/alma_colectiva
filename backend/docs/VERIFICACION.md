# Verificación de la entrega

Verificado el 12 de noviembre de 2026 con Node.js 24.22.1, ejecutando `npm test`.

Resultado: 10 pruebas contabilizadas por node:test, 10 aprobadas, 0 fallidas (una prueba contenedora y nueve subpruebas).

- Catálogos y datos iniciales, filtros publicados, OPTIONS/CORS permitido y origen rechazado.
- Login de los tres roles, contraseña incorrecta, registro y correo duplicado, perfil/email, exclusión de hashes y prevención de autoasignación de rol.
- Favoritos agregados idempotentemente y eliminados.
- Creación, revisión/publicación de campaña, acceso de otra ONG rechazado y verificación institucional.
- Donación de productos, rechazo de cancelación ajena, estados válidos, recepción y cantidades; rechazo de recepción duplicada.
- Pago pendiente/rechazado/aprobado, comprobantes privados, actualización monetaria una sola vez ante reintentos concurrentes.
- Moderación, protección del administrador principal, bloqueo inmediato de cuenta y campañas de ONG no verificadas ocultas.
- Paneles, JSON inválido y cierre de sesión.
- Reinicio del servidor manteniendo campañas, cantidades y donaciones persistidas.

Las pruebas usan peticiones HTTP reales a un puerto temporal y un archivo JSON temporal. No simulan Express ni la persistencia. Las pruebas no equivalen a una integración del frontend original; esa interfaz no se modificó ni se conectó durante esta entrega.

Comprobación adicional de los ejemplos entregados: cliente fetch (login/perfil/logout) y las 24 peticiones de la colección Postman, ejecutadas en orden por HTTP contra un servidor temporal. Todas respondieron correctamente. Se compararon los 71 archivos fuente extraídos del frontend con el ZIP original: idénticos byte por byte.
