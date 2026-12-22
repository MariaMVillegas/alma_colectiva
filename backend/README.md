# Alma Colectiva — Backend Node.js + Express + MySQL

API REST académica conectada al frontend React/Vite. En la configuración local usa MySQL de XAMPP y persiste ahí las cuentas, campañas, necesidades, donaciones y operaciones administrativas.

El frontend usa `src/services/api.js` para comunicarse con este servidor. Para iniciar la API, primero enciende MySQL en XAMPP e importa `alma_colectiva_xampp.sql` desde phpMyAdmin. La configuración local está en `.env`.

## 1. Ejecutar en Windows / Visual Studio Code

1. Instala Node.js 22.9 o posterior (también funciona con Node 24). Puedes verificarlo en la terminal con `node -v` y `npm -v`.
2. Inicia **MySQL** desde el panel de XAMPP e importa `alma_colectiva_xampp.sql` en phpMyAdmin.
3. Abre la carpeta **alma-colectiva-backend**, que contiene `package.json`, en Visual Studio Code. En una terminal ejecuta:

```bash
npm ci
npm start
```

4. Mantén esa terminal abierta. Abre en Chrome:

- http://localhost:3001/api/health
- http://localhost:3001/api/campaigns
- http://localhost:3001/api/product-needs

La primera URL debe mostrar `"status": "ok"`. Ver JSON es correcto: este proyecto es el servidor, no la interfaz visual.

Si PowerShell impide ejecutar `npm.ps1`, usa `npm.cmd ci` y `npm.cmd start`, o cambia el perfil de terminal a **Command Prompt**.

## 2. Probar comunicación cliente-servidor

Sin cerrar el backend, abre otra terminal en esta misma carpeta:

```bash
npm run demo
```

Visita **http://localhost:5174**. Usa «Consultar campañas», «Iniciar sesión demo» y «Consultar mi panel». Esta página independiente utiliza fetch y se comunica con el servidor en otro puerto, permitiendo comprobar CORS. No forma parte de tu frontend original. En Chrome, F12 → Network permite ver las solicitudes.

## 3. Cuentas de demostración

| Rol | Correo | Contraseña |
| --- | --- | --- |
| Donante | donante@demo.pe | AlmaDemo1 |
| ONG | ong@demo.pe | AlmaDemo1 |
| Administrador | admin@demo.pe | AlmaDemo1 |

El login responde `{ user, token, expiresAt }`. Para rutas privadas envía `Authorization: Bearer TOKEN`. El servidor comprueba rol y propietario de cada recurso. Las contraseñas de ejecución se guardan con hash scrypt; las claves públicas de las tres cuentas demo figuran en los datos originales de ejemplo.

## 4. Funcionalidades

- Inicio, catálogos, filtros, detalles de campañas, novedades y necesidades de productos.
- Registro de donantes y ONG; inicio/cierre de sesión, perfil y favoritos.
- Ofertas de productos: registro, cancelación pendiente, coordinación y recepción por la ONG destinataria.
- Donaciones monetarias: borrador y pago **simulado**, con resultado aprobado, rechazado o pendiente. Confirmar otra vez el mismo borrador no duplica el aporte.
- ONG: campañas propias, creación, edición, envío a revisión, cierre y eliminación de borradores sin aportes.
- Administración: verificación de ONG, moderación de campañas, activación de cuentas, incidencias e historial.
- Paneles por rol, validación de entradas, errores JSON y CORS configurable.
- Persistencia transaccional en MySQL y sincronización de las tablas relacionales del esquema.

## 5. Configuración opcional

Funciona sin `.env`. Para cambiar opciones, copia `.env.example` como `.env`. En PowerShell:

```powershell
Copy-Item .env.example .env
```

`DB_HOST`, `DB_PORT`, `DB_USER`, `DB_PASSWORD` y `DB_NAME` configuran MySQL. El `.env` incluido usa la configuración habitual de XAMPP (`root` sin contraseña); actualiza `DB_PASSWORD` si tu MySQL tiene una. `PORT`, `HOST` y `CORS_ORIGINS` configuran el servidor y los orígenes permitidos. `DATA_FILE` se usa como origen de migración inicial si aún no existe estado guardado en MySQL.

## Importar el esquema en XAMPP

El archivo `alma_colectiva_xampp.sql` crea la base `alma_colectiva`, sus tablas y una copia de los datos iniciales de demostración. Enciende **MySQL** desde el panel de XAMPP, abre `http://localhost/phpmyadmin`, entra a **Importar**, selecciona el archivo `.sql` y pulsa **Importar**.

Al iniciar por primera vez, el backend carga el estado existente de `data/db.json` en `app_runtime_state`. Después, MySQL es la fuente persistente y las tablas relacionales se actualizan en la misma transacción. El archivo JSON queda como copia de migración inicial.

Por defecto permite `localhost:5173`, `127.0.0.1:5173`, `localhost:3000`, `localhost:4200` y `localhost:5174`, con protocolo `http://`. Si Vite usa 5175 u otro puerto, agrégalo y reinicia el backend. Postman no necesita CORS. No uses `*` para ocultar un error de configuración.

## 6. Archivos

| Archivo | Para qué sirve |
| --- | --- |
| `src/server.js` | Arranque del servidor |
| `src/app.js` | Endpoints, reglas de negocio y permisos |
| `src/store.js` | Persistencia MySQL y sincronización de las tablas |
| `src/validation.js` | Validación compartida |
| `data/frontend-seed.json` | Copia serializada de los datos de tu frontend |
| `data/db.json` | Datos de origen para la primera migración a MySQL |
| `docs/API.md` | Contratos, endpoints y cuerpos de ejemplo |
| `docs/CONEXION_FRONTEND.md` | Correspondencia con tus componentes y contexto |
| `docs/ANALISIS_FRONTEND.md` | Análisis y decisiones de compatibilidad |
| `examples/api-client.js` | Cliente fetch de demostracion independiente |
| `examples/prueba-api.html` | Cliente de prueba independiente |
| `examples/Alma_Colectiva.postman_collection.json` | Colección importable en Postman |
| `test/api.test.js` | Pruebas de integración con HTTP real y datos temporales |

## 7. Pruebas y datos

```bash
npm test
```

Las pruebas usan una carpeta temporal; no borran tu `data/db.json`. Comprueban los permisos, CORS, persistencia al reiniciar, estados, bloqueo de cuentas y reintentos de pago.

Para reiniciar los datos de MySQL, respalda la base `alma_colectiva` antes de reemplazar sus registros. No borres `data/db.json` para limpiar la base después de la migración: la aplicación ya utiliza el estado guardado en MySQL.

## Alcance de esta versión

- Proyecto academico local. Ejecuta un solo proceso del backend contra la base MySQL local.
- Las sesiones duran ocho horas y viven en memoria: al reiniciar hay que iniciar sesión otra vez. Los registros sí permanecen.
- No hay cobros reales, pasarela de pago ni cargos recurrentes automáticos. «Donación recurrente» es descriptivo, igual que en el frontend.
- Las fotos de donaciones conservan **nombres**, igual que el objeto que construye tu frontend. No se suben archivos de fotos. El logo y la imagen de campaña aceptan texto/URL o data URL hasta 3 millones de caracteres; límite total de petición 4 MB.
- Las series históricas de gráficos y novedades son ejemplos extraídos del frontend; están identificadas como demo. Los listados y los totales actuales de donaciones provienen de los registros guardados. Los importes iniciales recaudados del catálogo son saldos de ejemplo; no se reconstruyen sumando un historial parcial.
- Algunas ONG de catálogo no tienen cuenta de acceso demo. Se conservan como destinatarias, sin inventar credenciales.
- No se implementa envío de correos, recuperación por email ni verificación externa de instituciones.

Referencias técnicas: [Express API](https://expressjs.com/en/api/), [CORS](https://expressjs.com/en/resources/middleware/cors/), [manejo de errores](https://expressjs.com/en/guide/error-handling/).
