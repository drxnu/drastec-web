# DrasTec – Tienda online

Web estática (un solo `index.html`) de DRASTEC IMPORT S.A.C., publicada con GitHub Pages.

- **Productos y precios:** solo desde la hoja de Google "DrasTec – Productos de la web" (compartida como "Cualquier persona con el enlace: lector"). Si la hoja no carga, la web no inventa productos: muestra un aviso con el WhatsApp.
- **Fotos de productos:** `img/p/` (lista en `img/p/fotos.json`). Imágenes de la portada: `img/hero/`.
- **Pedidos:** se confirman por WhatsApp. Pagos por transferencia o Yape/Plin.
- **Páginas legales:** Términos, Privacidad, Envíos, Preguntas frecuentes y Libro de Reclamaciones (rutas `#terminos`, `#privacidad`, `#envios`, `#preguntas`, `#reclamaciones`).
- **Regla Kaizen:** lo simple primero. No dejar en la web datos de ejemplo, versiones de prueba ni archivos sin uso.
- **Libro de Reclamaciones:** el formulario `#reclamaciones` envía la hoja a un Apps Script de la cuenta dxn@drastec.com (`google/reclamos-apps-script.gs`, URL en `LR_API`). Este le da número correlativo (LR-AAAA-0001), la anota en la hoja privada "Libro de Reclamaciones DrasTec" con la fecha límite de respuesta, y envía la hoja a dxn@drastec.com y una copia al cliente. Si `LR_API` está vacía o falla, el cliente la envía desde su correo o WhatsApp.
