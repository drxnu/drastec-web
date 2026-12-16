# DrasTec web: reglas para Claude

Web estática (un solo `index.html`) en GitHub Pages. No hay servidor, base de datos, cuentas de usuario ni pasarela de pago.
Productos y precios vienen de una hoja de Google pública (solo lectura). Los pedidos se confirman y se pagan por WhatsApp,
transferencia o Yape/Plin. Filosofía Kaizen: lo más simple es mejor; no agregar servidores ni librerías para "cumplir" una regla.

## Reglas de seguridad (obligatorias)

1. **Nada de secretos en el repo.** Todo lo que está aquí es público. Tokens o claves (p. ej. apis.net.pe) van solo como
   secreto del Worker de Cloudflare (`cloudflare/ruc-worker.js`), nunca en `index.html`. No subir `.env`, llaves ni el CSV
   de costos del proveedor (está en `.gitignore`).
2. **La hoja es texto, nunca HTML.** Todo dato de la hoja pasa por `cleanRow` (quita `< >`), el `id` debe cumplir
   `SAFE_ID` y las fotos `SAFE_IMG`. Al pintar datos de la hoja o del cliente dentro de HTML, usa `esc()`. No uses
   `eval`, `new Function` ni `document.write`.
3. **El navegador no es fuente de verdad.** Precio, total, stock y cantidades del carrito se pueden alterar desde el navegador
   o editando el mensaje de WhatsApp. El pedido solo se acepta tras revisar cada SKU contra la hoja y ver el pago en el banco
   o Yape. Nunca se marca un pedido como pagado por algo que diga la web o el cliente.
4. **Cantidades:** enteros de 1 al stock. Precio vacío = "Precio por confirmar", nunca se puede comprar.
5. **Política de contenido (CSP):** la etiqueta `Content-Security-Policy` del `<head>` limita de dónde se cargan scripts y a
   dónde se conecta la web. Si agregas un servicio nuevo (otra API, otra fuente), añádelo ahí a propósito; no la borres.
6. **No cargar scripts de terceros** (analytics, widgets, CDNs) sin que gioia lo pida. Cada script externo puede leer todo.
7. **Enlaces externos** con `target="_blank"` llevan `rel="noopener"`.
8. **Worker de RUC:** solo responde a los orígenes de `ORIGINS`, valida el RUC con regex y no devuelve errores internos.
9. **Datos personales** (DNI, RUC, dirección, celular) no se guardan en ningún servidor ni en `localStorage`; solo viajan
   en el mensaje de WhatsApp o correo que el cliente envía.
   Única excepción, porque la ley obliga a guardarlo: el Libro de Reclamaciones (`google/reclamos-apps-script.gs`) anota
   cada hoja en una hoja de Google privada de la cuenta dxn@drastec.com y la envía por correo a DrasTec y al cliente.
10. **Cuentas bancarias y Yape** están fijas en `CUENTAS` dentro de `index.html`. Cualquier cambio a esos números se revisa
    con gioia antes de unir: es lo primero que alguien malintencionado querría cambiar.

## Revisión antes de unir un PR

- Buscar claves: `git diff main | grep -iE "token|apikey|api_key|secret|password|bearer"`.
- Probar la web con la hoja real (catálogo, ficha, carrito, pedido) y revisar que la consola no muestre errores de CSP.
