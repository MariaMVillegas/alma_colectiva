# Contrato de la API

Base: `http://localhost:3001/api`. Rutas JSON. Las listas son arrays directos, sin envoltorio `data`, y no usan paginación en esta versión académica. Detalles y creaciones devuelven objetos. El servidor genera los IDs. POST crea con 201; GET/PUT/PATCH responden 200; logout/eliminar borrador responden 204 sin contenido.

Error uniforme:

```json
{"error":{"message":"Descripción del problema."}}
```

Códigos: 400 entrada inválida; 401 sesión/credenciales inválidas; 403 rol, propietario u origen no permitido; 404 recurso no encontrado; 409 conflicto de estado o correo duplicado; 413 cuerpo demasiado grande; 500 error interno. Enviar `Content-Type: application/json` en POST, PATCH y PUT. Las operaciones sin datos usan `{}`.

## Público

| Método | Ruta | Respuesta |
| --- | --- | --- |
| GET | /health | Estado del servicio |
| GET | /home | categories, campaigns destacadas, organizations del inicio |
| GET | /catalogs | campaignFilters, productFilters, productDonationForm, frequencies, paymentMethods, roleLabels |
| GET | /campaigns | Catálogo público combinado |
| GET | /campaigns/:id | Campaña y story/purpose/donationUse si figuran en el original |
| GET | /campaigns/:id/updates | Actualizaciones de la campaña, si existen |
| GET | /product-needs | Necesidades de productos |
| GET | /product-needs/:id | Detalle de necesidad |
| GET | /organizations | ONG verificadas; sin datos de cuenta privados |

Listados de campañas/necesidades aceptan `search`, `category`, `location`, `type`, `status`, `condition`, `urgency`, `organizationId` según campos del recurso. `sort=recent` ordena por publishedAt; `sort=title` por título/nombre. Ejemplo: `/campaigns?category=Educaci%C3%B3n&type=Dinero`.

Los IDs públicos originales (aulas-abiertas, raices-verdes, zapatillas-escolares, etc.) se mantienen. Las nuevas campañas tienen ID generado. Las campañas ONG públicas convierten `Publicada` a `Activa`; `managementStatus` conserva el estado administrativo y `donationTypes` el tipo original, incluido `Ambas`.

## Sesiones y perfiles

| Método | Ruta | Acceso / entrada |
| --- | --- | --- |
| POST | /auth/login | Público: email, password |
| POST | /auth/register/donor | Público: name, lastName, email, password; phone opcional |
| POST | /auth/register/ngo | Público: organizationName, institutionalEmail, password, description, category, department, district, address, representativeName; phone, representativeRole, representativePhone opcionales en API |
| POST | /auth/forgot-password | 501. Recuperación por correo aún no disponible |
| GET | /auth/me | Sesión: usuario sin hash/contraseña |
| POST | /auth/logout | Sesión: {} |
| PATCH | /me/profile | Donante: firstName, lastName, email, phone; ONG: organizationName, description, category, location, address, contactName, email, phone, logo |

Login y registros retornan `{ user, token, expiresAt }`; registro da 201. Contraseña de registro: 8–128 caracteres. Correos normalizados a minúsculas y únicos. Actualizar email modifica el correo de inicio de sesión. Roles, contraseñas y estado de verificación no se pueden cambiar desde el perfil. Los campos adicionales no autorizados no se copian al registro.

Ejemplo:

```json
{"email":"donante@demo.pe","password":"AlmaDemo1"}
```

En las demás peticiones privadas enviar `Authorization: Bearer <token>`. Un donante nuevo no hereda registros demo. La ONG nueva comienza pendiente de verificación. No existe registro público de administradores.

## Donante

| Método | Ruta | Entrada / resultado |
| --- | --- | --- |
| GET | /me/dashboard | Perfil, donaciones, favoritos, total confirmado |
| GET | /me/favorites | Lista de IDs |
| PUT | /me/favorites/:id | {}; agrega sin duplicar |
| DELETE | /me/favorites/:id | Elimina y devuelve lista actual |
| GET | /me/product-donations | Solo propias |
| POST | /product-donations | Registra oferta |
| PATCH | /me/product-donations/:id/cancel | {}; solo pendiente de coordinación |
| GET | /me/money-donations | Historial monetario propio |
| POST | /money-donation-drafts | Borrador monetario |
| GET | /me/money-donation-draft | Último borrador propio o null |
| POST | /payment-attempts | Crea o recupera la orden de prueba de Checkout Pro |
| GET | /payment-attempts/:id | Intento/comprobante propio |

Producto (los datos de contacto pueden omitirse si existen en el perfil):

```json
{
  "productName": "Libros infantiles",
  "description": "Tres libros completos en buen estado",
  "category": "Libros",
  "quantity": 3,
  "condition": "Muy buen estado",
  "department": "Loreto",
  "province": "Maynas",
  "district": "Iquitos",
  "modality": "Entrega directa",
  "destination": "need:libros-biblioteca",
  "donorName": "Lucía Mendoza",
  "donorEmail": "donante@demo.pe",
  "donorPhone": "999000111",
  "photoNames": ["libros.jpg"]
}
```

Destino: `needId`, `destination: need:ID`, `organizationId`, `destination: org:NOMBRE` o `destinationName`. Para campaña concreta usar `campaignId`; si es campaña ONG también `campaignProductId`. Elige una sola forma de destino. Se requieren cantidad entera positiva y 1–4 nombres de foto. El donante no decide estado ni propietario. El servidor usa `Pendiente de coordinación`.

Borrador monetario:

```json
{"campaignId":"aulas-abiertas","amount":50,"frequency":"Donación única","firstName":"Lucía","lastName":"Mendoza","email":"donante@demo.pe"}
```

`amount`: 1–1 000 000, hasta dos decimales, expresado en soles como el frontend. Frecuencia: `Donación única` o `Donación recurrente`; no activa cobros futuros. El servidor devuelve un `draftId` nuevo, que debes reutilizar al reintentar su pago.

Para reintentar la creación de un borrador se puede enviar el mismo `requestId` (UUID) junto con los mismos datos.

| Método | Ruta | Resultado |
| --- | --- | --- |
| POST | /payment-attempts | Recibe `{"draftId":"ID_DEVUELTO"}` y devuelve `checkoutUrl` para navegar a Mercado Pago |
| POST | /checkout/:draftId/verify | Recibe `{}` y devuelve el resultado consultado en Orders para el donante autenticado |
| GET | /checkout/history | Operaciones de prueba del donante, de la ONG autenticada o de todas las campañas para administración |
| GET | /checkout/progress | Recaudación de prueba de campañas públicas por identificador |
| POST | /mercadopago/webhook | Notificación firmada de Mercado Pago, sin token de sesión |

El resultado de la API es `pending`, `rejected` o `approved`. La aplicación nunca obtiene el estado de la URL de retorno. Los aportes aprobados tienen `isTest: true` y aumentan `testRaised` y `testDonations` sin cambiar `raised` ni `donations`. Consulta la [guía de despliegue](MERCADO_PAGO.md).

## ONG

Todos los endpoints deducen la organización desde la sesión. No aceptan elegir otra ONG por body o query.

| Método | Ruta | Entrada / resultado |
| --- | --- | --- |
| GET | /ngo/dashboard | organization, campaigns, products, moneyDonations y serie histórica demo |
| GET | /ngo/campaigns | Campañas propias con estados administrativos |
| POST | /ngo/campaigns | Crea campaña con campos de abajo |
| PUT | /ngo/campaigns/:id | Sustituye campos editables; requiere todos los campos obligatorios |
| PATCH | /ngo/campaigns/:id/close | {}: cerrar |
| DELETE | /ngo/campaigns/:id | Solo borrador sin aportes ni productos recibidos |
| GET | /ngo/product-donations | Productos recibidos/ofrecidos a esta ONG |
| GET | /ngo/money-donations | Aportes monetarios destinados a esta ONG |
| PATCH | /ngo/product-donations/:id | Coordinar, cancelar o recibir |

Campaña:

```json
{
  "title":"Lectura en comunidad",
  "description":"Compra de libros y recepción de material para un aula",
  "category":"Educación",
  "location":"Abancay",
  "image":"",
  "imageAlt":"Libros escolares",
  "startDate":"2026-11-12",
  "endDate":"2027-06-30",
  "type":"Ambas",
  "goal":1500,
  "status":"Pendiente de revisión",
  "products":[{"name":"Libros","category":"Libros","description":"Lectura infantil","required":40,"conditions":"Completos y limpios"}]
}
```

`type`: Dinero, Productos o Ambas. Dinero/Ambas exige goal positivo. Productos/Ambas exige productos con name/category/required; el servidor asigna sus IDs y received=0. Para editar productos existentes conserva sus IDs; no se permite eliminar uno con recepciones. Las nuevas campañas solo pueden ser `Borrador` o `Pendiente de revisión`. Enviar a revisión requiere ONG verificada. Raised, donations, organization y aprobación no se toman del cliente.

Cambios en productos:

```json
{"status":"En coordinación"}
```

```json
{"status":"Recibido","receivedQuantity":3,"receivedDate":"2026-11-12","observations":"Entrega completa"}
```

Transiciones: Pendiente de coordinación → En coordinación/Cancelado; En coordinación → Recibido/Cancelado. La cantidad recibida debe ser entera, positiva y no exceder la ofrecida. Un finalizado no puede recibirse nuevamente. Si se vinculó una necesidad/producto de campaña, se actualiza su acumulado. El donante ve Entregado; la ONG ve Recibido.

## Administración

| Método | Ruta | Entrada / resultado |
| --- | --- | --- |
| GET | /admin/dashboard | Listas, totales actuales, historial y series históricas demo |
| GET | /admin/organizations | Todas las organizaciones |
| GET | /admin/campaigns | Campañas gestionadas por ONG |
| GET | /admin/users | Cuentas y registros demo administrativos |
| GET | /admin/reports | Incidencias |
| GET | /admin/history | Acciones registradas |
| PATCH | /admin/organizations/:id | status, reason opcional |
| PATCH | /admin/campaigns/:id | status, reason opcional |
| PATCH | /admin/users/:id | status |
| PATCH | /admin/reports/:id | status, note opcional |

- Organización: Verificada, Rechazada o Pendiente de verificación.
- Campaña pendiente: Publicada o Rechazada. Publicada: Suspendida o Cerrada. Suspendida: Publicada o Cerrada. Rechazada: Publicada. Para publicar, la ONG debe estar verificada. Una cerrada no se reabre.
- Usuario: Activo o Inactivo. El administrador principal no puede desactivarse. Las sesiones de una cuenta desactivada dejan de ser válidas inmediatamente.
- Reporte: Pendiente, En revisión, Resuelto, Desestimado.
- Las mutaciones administrativas generan historial con el actor real de la sesión.

En el prototipo existen usuarios administrativos de muestra sin contraseña/cuenta de login. Se preservan para la vista; no adquieren acceso por activarlos. Los ocho registros de campañas de catálogo son ejemplos públicos; `/admin/campaigns` gestiona las campañas del flujo ONG, como en el frontend.
