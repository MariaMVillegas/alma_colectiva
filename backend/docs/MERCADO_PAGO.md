# Mercado Pago Checkout Pro en pruebas

La aplicación usa [Checkout Pro vía Orders para Perú](https://www.mercadopago.com.pe/developers/es/docs/checkout-pro-orders/create-order). Cada intento crea una orden de pago único. Ni el navegador ni el backend de Alma Colectiva recogen datos de la tarjeta. Utiliza datos de donante ficticios y una cuenta de prueba propia de Alma Colectiva. El correo del formulario se envía al proveedor.

## Railway

| Servicio | Variable | Valor |
| --- | --- | --- |
| Backend | `MP_ACCESS_TOKEN` | Access Token **de prueba** de la aplicación peruana. Se exige prefijo `TEST-`. |
| Backend | `MP_WEBHOOK_SECRET` | Firma secreta del webhook de esa misma aplicación. |
| Backend | `FRONTEND_URL` | Origen HTTPS del frontend, sin ruta, por ejemplo `https://front.example`. |
| Backend | `CORS_ORIGINS` | Incluye el origen anterior sin barra final. Separa varios orígenes con comas. |
| Frontend | `VITE_API_URL` | URL pública HTTPS del backend con `/api`, por ejemplo `https://api.example/api`. Se incorpora al compilar. |

Conserva los secretos únicamente en el backend. No hace falta una Public Key para navegar a la URL devuelta por Orders. Mantén la configuración existente de TiDB con `DB_DRIVER=mysql`, `DB_SSL=true` y `DB_SSL_CA=isrgrootx1.pem`, el puerto asignado por Railway y una réplica de la API. Las sesiones del servidor residen en memoria. Un reinicio obliga a volver a iniciar sesión.

Usa `npm start` en el servicio de backend y `npm run build` desde la raíz para el frontend. Publica `code/dist` con fallback de SPA a `index.html` para las rutas de React, especialmente `/donar/comprobante/:draftId`. Vuelve a desplegar ambos servicios después de configurar las variables. `GET /api/health` debe mostrar `payments: "mercadopago-test"`. Esa etiqueta comprueba la configuración local, no la validez del token en Mercado Pago.

## Notificaciones y retorno

1. En [Tus integraciones](https://www.mercadopago.com.pe/developers/panel/app) selecciona la aplicación de Checkout Pro, abre Webhooks y elige Configurar notificaciones.
2. En **modo pruebas** registra `https://api.example/api/mercadopago/webhook` con el dominio público de tu backend. Selecciona **Pagos** y, si el panel ofrece **Orders** para esta integración, selecciónalo también. Las órdenes comerciales del flujo anterior son distintas.
3. Guarda, copia la firma secreta a `MP_WEBHOOK_SECRET` y despliega el backend. Un POST manual sin firma devuelve 401. Una notificación ficticia del simulador sin un recurso consultable no acredita una donación.
4. Las [URLs de retorno](https://www.mercadopago.com.pe/developers/es/docs/checkout-pro-orders/web-integration/configure-back-urls) se envían en cada orden. El comprobante consulta la orden en el servidor. Si no vuelve el navegador, el [webhook](https://www.mercadopago.com.pe/developers/es/docs/checkout-pro-orders/resources/notifications/webhooks) permite actualizarla. El donante puede consultar de nuevo desde su historial.

Los eventos se validan mediante HMAC SHA-256 de `data.id`, `x-request-id` y `ts`. Para un ID numérico se recupera el pago desde la API y se localiza su borrador por referencia externa. Para un ID de orden de prueba se localiza directamente el intento. Solo se confirma una orden de prueba propia con referencia, moneda PEN e importe coincidentes, estado `processed`, detalle `accredited` e importe total acreditado correcto.

## Persistencia y verificación

Se reutilizan `money_donation_drafts`, `payment_attempts`, `money_donations`, `campaigns` y `app_runtime_state`. No se necesita importar SQL ni modificar el esquema. El UUID del borrador se reutiliza como clave de idempotencia y el identificador de la orden forma parte de la clave primaria de la transacción. La actualización del estado, la donación y el progreso se guarda en una misma transacción. Los reembolsos y las suscripciones quedan fuera de este flujo.

Para probar en Railway inicia sesión con correo y contraseña del backend. Los accesos por rol requieren autenticación. Elige una campaña monetaria publicada, escribe el importe en soles y entra a Mercado Pago. Usa únicamente las [tarjetas y escenarios de prueba oficiales](https://www.mercadopago.com.pe/developers/es/docs/checkout-pro-orders/integration-test/test-purchase-with-card). Como titular usa `APRO` para aprobación, `CONT` para pendiente u `OTHE` para rechazo. Comprueba que el pago aprobado aparezca una sola vez en el historial después de recargar. La ONG verá únicamente sus campañas.

## Pruebas locales aisladas

- Con las dependencias instaladas ejecuta `npm test` desde `backend` sin `TEST_MYSQL` para usar un archivo temporal. Para probar MySQL usa exclusivamente una instancia de desarrollo desechable sin TLS y `TEST_MYSQL=1`. El test crea y elimina su propia base aleatoria.
- Desde `code` ejecuta `node test/checkout.mjs` con Microsoft Edge y `playwright-core` disponibles. Puedes instalar este último en una carpeta temporal con `npm install --prefix <carpeta> --no-save playwright-core` y definir `NODE_PATH` como su subdirectorio `node_modules`. La prueba levanta Vite en el puerto local 44771 y un backend JSON temporal. Intercepta la navegación externa y usa respuestas de Orders controladas.
