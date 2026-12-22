# Frontend, API y MySQL

El frontend `Alma Colectiva visual identity` usa `src/services/api.js` para comunicarse con esta API en `http://localhost:3001/api`. La API autentica las solicitudes y guarda el estado de la aplicación en MySQL, en la base `alma_colectiva`.

## Iniciar el proyecto

1. En XAMPP, inicia **MySQL**. Importa `alma_colectiva_xampp.sql` desde phpMyAdmin si aún no has creado el esquema.
2. Revisa el archivo `.env` del backend. La configuración incluida usa `127.0.0.1:3306`, base `alma_colectiva`, usuario `root` y contraseña vacía, valores habituales de XAMPP. Cambia `DB_PASSWORD` si corresponde.
3. En una terminal del backend, ejecuta `npm start`.
4. En otra terminal, inicia el frontend con `pnpm dev`.

Comprueba el API en `http://localhost:3001/api/health`. El servidor espera a que MySQL esté disponible antes de aceptar peticiones; si MySQL está detenido o las credenciales no coinciden, no inicia.

## Persistencia

`app_runtime_state` contiene el estado de aplicación que utiliza la API. Las tablas relacionales (`users`, `organizations`, `campaigns`, `product_needs`, `product_donations`, `money_donations`, favoritos y tablas administrativas) se sincronizan en la misma transacción cada vez que cambia el estado.

En el primer inicio, si MySQL todavía no tiene estado de aplicación, el backend copia el contenido existente de `data/db.json` a MySQL. Después, MySQL es la fuente persistente. Puedes volver a importar el SQL: las filas iniciales usan `INSERT IGNORE` y no sustituyen los datos ya guardados.

El token de sesión se conserva en memoria y vence a las ocho horas; después de reiniciar el servidor o recargar la página, vuelve a iniciar sesión. Las operaciones de pago son simuladas y no cobran dinero real.
