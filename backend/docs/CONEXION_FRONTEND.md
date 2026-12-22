# Conexión de React con Railway y TiDB

En el servicio del frontend configura `VITE_API_URL=https://alma-backend-production-fd878e3b.up.railway.app/api` **antes de compilar** y ejecuta `npm run build` en la raíz. Publica `code/dist` con fallback a `index.html`. Vite integra el valor en el JavaScript generado. Un cambio de variable requiere una compilación nueva. En desarrollo se puede usar `VITE_API_URL=http://localhost:3001/api` y ejecutar `pnpm dev` en `code`.

En el backend configura `CORS_ORIGINS` con el origen del frontend sin barra final, `DB_DRIVER=mysql`, los parámetros de TiDB y TLS. Conserva las variables privadas de [Mercado Pago](MERCADO_PAGO.md) solo en el backend. Ejecuta `npm start` en `backend`. Comprueba `GET /api/health` y que la pestaña Red del navegador muestre solicitudes a la API esperada.

## Persistencia

El servidor carga la fila 1 de `app_runtime_state` o reconstruye el estado desde las tablas relacionales si falta. Las cuentas y las credenciales proceden de `users`. Al guardar se bloquea la instantánea, se aplican solo los cambios relacionales y se actualiza la instantánea en la misma transacción. No se importa JSON local a MySQL. No reimportes el SQL en producción.

El registro responde con 201 después de confirmar la transacción. El navegador conserva en `sessionStorage` solo el token y su vencimiento y recupera el perfil mediante `/api/auth/me`. Las sesiones del servidor viven en memoria durante un máximo de ocho horas. Usa una réplica y vuelve a iniciar sesión después de reiniciar el backend. Las cuentas y los aportes permanecen en MySQL.

## Verificación aislada

Ejecuta los tests de `backend` con `TEST_MYSQL=1` únicamente sobre una instancia local de pruebas con `DB_SSL=false`. La suite crea un esquema aleatorio y lo elimina al terminar. Incluye un registro y un nuevo login con procesos Node separados. Para las pruebas del navegador consulta [la guía de pruebas](MERCADO_PAGO.md).
