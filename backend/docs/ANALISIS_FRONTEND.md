# Análisis del frontend entregado

Se revisaron el enrutamiento, AuthContext, módulos de datos, formularios de registro, perfiles, donaciones, pagos simulados y paneles de donantes, ONG y administración del ZIP original.

## Hallazgos

- React con Vite y React Router. No es Angular.
- `src/data/home.js`, `campaigns.js` y `products.js` contienen los catálogos públicos: ocho campañas base y ocho necesidades. El contexto agrega una campaña ONG publicada y verificada, para nueve campañas públicas iniciales.
- `AuthContext.jsx` concentra el estado y las operaciones. El login busca en `demoAccounts`; los registros y cambios desaparecen al recargar. No existe contrato HTTP previo que pudiera conectarse solamente arrancando un servidor.
- Hay tres roles internos: `donor`, `ngo`, `admin`. Los textos visuales permanecen en español.
- `DonationProductPage.jsx` entrega `productName`, `quantity`, `destination`, `destinationName`, datos de contacto y `photoNames`. No envía los bytes de las imágenes.
- `MoneyDonationPage.jsx` usa `Donación única` y `Donación recurrente`. `PaymentSimulationPage.jsx` permite `card`, `wallet`, `transfer`, y resultados `approved`, `rejected`, `pending`; no recoge números de tarjeta ni CVV.
- La ONG necesita administrar campañas, coordinar productos, registrar recepciones y editar perfil. Administración revisa ONG/campañas, gestiona cuentas e incidencias.

## Decisiones de compatibilidad

1. Se serializaron los exports de los ocho módulos de datos; se preservaron sus textos, imágenes, IDs de catálogo y ejemplos. El servidor agrega identificadores de propietario y destinatario.
2. El frontend usa `demo-ngo` para la cuenta de Manos del Valle y `org-001` para la misma institución en administración. El backend los relaciona con `organizations.accountId = demo-ngo`; `organizationId` en campañas/donaciones es `org-001`. No se alteró el frontend para resolver esta diferencia: queda documentada para la integración.
3. Las ONG de catálogos y las del panel no son idénticas. Se crean referencias de organización por nombre (`catalogOnly`), sin cuentas ficticias adicionales.
4. Las donaciones iniciales del donante se asignan solo a `demo-donor`. Un usuario nuevo empieza con sus listas vacías; no ve donaciones de otros.
5. Los campos `id`, propietario, estado inicial, fecha, monto recaudado y aprobación se asignan/controlan en el servidor. Un cliente no puede adjudicarse permisos de administrador enviando `role`.
6. El registro ahora requiere contraseña y la persiste mediante hash. El cliente deberá enviar `password`, que ya existe en los formularios pero el contexto original descartaba.
7. La recepción usa `Recibido` en el panel ONG y `Entregado` en el panel donante. El servidor transforma la misma donación, evita recibir dos veces y actualiza la cantidad del destino vinculado.
8. Una oferta con `destination: org:NOMBRE` queda asociada a la ONG, como permite el frontend original. Para actualizar el avance de un producto de campaña específico, envía también `campaignId` y `campaignProductId`; el servidor no inventa esa relación.
9. Los pagos son siempre simulados y se confirman una sola vez por `draftId`. Los intentos pendientes/rechazados no aumentan la recaudación. El recibo es accesible solo para su donante.
10. Una ONG no puede publicarse una campaña a sí misma. Al editar debe guardar como borrador o reenviar a revisión. Esto evita conservar aprobación administrativa después de cambiar el contenido.
11. Se conservan las fechas históricas del prototipo: la disponibilidad depende del estado de campaña; no se cierran automáticamente por el calendario actual. Así la demostración sigue siendo reproducible.
12. Los textos visuales que dicen «solo durante esta sesión» seguirán presentes hasta que se autorice cambiar el frontend. El backend sí guarda los datos.

## Correspondencia con la consigna

| Requisito de la imagen | Resultado |
| --- | --- |
| API propia con Node.js y Express | Implementada |
| Servir datos antes quemados en el frontend | Catálogos, detalles, filtros, paneles y ejemplos en endpoints |
| Memoria/archivo JSON sin base de datos | JSON persistente y sesiones en memoria |
| Diseño REST | GET, POST, PUT, PATCH, DELETE y códigos HTTP |
| Manejo de CORS | Lista explícita de orígenes y OPTIONS |
| Comunicación desde cliente con fetch | Cliente independiente y módulo opcional incluidos |
| El frontend original consume la API | Pendiente de integrar; no se modificó por instrucción de la usuaria |
