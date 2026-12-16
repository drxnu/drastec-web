// Libro de Reclamaciones de DrasTec: recibe la hoja desde la web, le da número correlativo,
// la anota en esta hoja de Google y la envía por correo a DrasTec y al cliente.
// Va pegado en Extensiones → Apps Script de la hoja "Libro de Reclamaciones DrasTec" (cuenta dxn@drastec.com).
// Implementar → Nueva implementación → Aplicación web → Ejecutar como: Yo · Acceso: Cualquier persona.
// La URL que da (termina en /exec) va en LR_API dentro de index.html. No hay claves: la URL sola no da acceso a la hoja.

const EMPRESA = "DRASTEC IMPORT S.A.C.", RUC = "20615647480", CORREO = "dxn@drastec.com";
const DIRECCION = "Av. Miramar Mz. N Lote 28, Dpto. 2 Int. 2, Urb. Santa Isabel, Chorrillos, Lima, Perú";
// Si el script no está dentro de la hoja (proyecto aparte), pon aquí el ID de la hoja (está en su URL).
const HOJA_ID = "";
const SITIOS = ["drxnu.github.io", "drastec.com", "www.drastec.com"];
const MAX_POR_HORA = 30; // freno contra envíos masivos
const CAMPOS = { nom: 120, doc: 40, dir: 200, tel: 30, mail: 120, apod: 120, bien: 10, monto: 20, ped: 60, desc: 300, tipo: 10, det: 3000, pedido: 1500 };
const OBLIG = ["nom", "doc", "dir", "tel", "mail", "desc", "det", "pedido"];
const ENCABEZADO = ["N.°", "Fecha", "Responder antes de", "Tipo", "Nombre", "Documento", "Domicilio", "Teléfono", "Correo",
  "Apoderado", "Producto/Servicio", "Monto S/", "Pedido/comprobante", "Descripción", "Detalle", "Pedido del cliente", "Respuesta / estado"];

function doPost(e) {
  try {
    const d = JSON.parse((e && e.postData && e.postData.contents) || "{}");
    if (d.web) return json({ ok: true, num: "" }); // campo trampa: solo lo llenan robots
    const c = {};
    for (const k in CAMPOS) c[k] = String(d[k] || "").replace(/[<>]/g, "").trim().slice(0, CAMPOS[k]);
    if (OBLIG.some(k => !c[k]) || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(c.mail)) return json({ ok: false, error: "datos" });
    c.tipo = c.tipo === "Queja" ? "Queja" : "Reclamo";
    c.bien = c.bien === "Servicio" ? "Servicio" : "Producto";

    // Casilla "No soy un robot": la clave secreta va en Configuración del proyecto → Propiedades de la secuencia de comandos → RECAPTCHA_SECRET.
    const secreto = PropertiesService.getScriptProperties().getProperty("RECAPTCHA_SECRET");
    if (secreto) {
      const v = JSON.parse(UrlFetchApp.fetch("https://www.google.com/recaptcha/api/siteverify",
        { method: "post", payload: { secret: secreto, response: String(d.captcha || "") }, muteHttpExceptions: true }).getContentText());
      if (!v.success || !SITIOS.includes(v.hostname)) return json({ ok: false, error: "captcha" });
    }

    const cache = CacheService.getScriptCache(), n = Number(cache.get("n") || 0);
    if (n >= MAX_POR_HORA) return json({ ok: false, error: "limite" });
    cache.put("n", String(n + 1), 3600);

    const lock = LockService.getScriptLock(); lock.waitLock(20000);
    const sh = hoja(), ahora = new Date(), anio = ahora.getFullYear();
    const props = PropertiesService.getScriptProperties(), clave = "ultimo-" + anio;
    const correl = Number(props.getProperty(clave) || 0) + 1;
    props.setProperty(clave, String(correl));
    const num = "LR-" + anio + "-" + String(correl).padStart(4, "0");
    const limite = diasHabiles(ahora, 15), tz = "America/Lima";
    const f = x => Utilities.formatDate(x, tz, "dd/MM/yyyy HH:mm"), fd = x => Utilities.formatDate(x, tz, "dd/MM/yyyy");
    sh.appendRow([num, f(ahora), fd(limite), c.tipo, c.nom, c.doc, c.dir, c.tel, c.mail, c.apod, c.bien, c.monto, c.ped, c.desc, c.det, c.pedido, "Pendiente"]
      .map(v => /^[=+\-@]/.test(v) ? "'" + v : v)); // que nada se lea como fórmula
    lock.releaseLock();

    const txt = "HOJA DE RECLAMACIÓN " + num + "\nFecha: " + f(ahora) + "\nProveedor: " + EMPRESA + " - RUC " + RUC + "\nDomicilio: " + DIRECCION +
      "\n\n1. CONSUMIDOR\nNombre: " + c.nom + "\nDocumento: " + c.doc + "\nDomicilio: " + c.dir + "\nTeléfono: " + c.tel + "\nCorreo: " + c.mail +
      (c.apod ? "\nPadre/madre/apoderado: " + c.apod : "") +
      "\n\n2. BIEN CONTRATADO\nTipo: " + c.bien + "\nMonto: S/ " + (c.monto || "-") + "\nPedido/comprobante: " + (c.ped || "-") + "\nDescripción: " + c.desc +
      "\n\n3. DETALLE\nTipo: " + c.tipo + "\nDetalle: " + c.det + "\nPedido: " + c.pedido;

    MailApp.sendEmail({ to: CORREO, replyTo: c.mail, name: "Web DrasTec",
      subject: "Libro de Reclamaciones " + num + " (" + c.tipo + ") - responder antes del " + fd(limite),
      body: txt + "\n\nPlazo legal de respuesta: 15 días hábiles (hasta el " + fd(limite) + " aprox., sin contar feriados).\nResponde a este correo para escribirle al cliente." });
    MailApp.sendEmail({ to: c.mail, replyTo: CORREO, name: "DrasTec",
      subject: "Tu hoja de reclamación " + num + " - DrasTec",
      body: "Hola " + c.nom + ",\n\nRegistramos tu " + c.tipo.toLowerCase() + " con el número " + num +
        ". Esta es tu constancia. Te responderemos en un plazo máximo de 15 días hábiles.\n\n" + txt +
        "\n\nLa formulación del reclamo no impide acudir a otras vías de solución de controversias ni es requisito previo para interponer una denuncia ante el INDECOPI.\n\n" +
        EMPRESA + " · RUC " + RUC + " · " + CORREO });
    return json({ ok: true, num: num, fecha: f(ahora) });
  } catch (err) {
    console.error(err);
    return json({ ok: false, error: "interno" }); // no se muestran detalles internos
  }
}

function hoja() {
  const ss = HOJA_ID ? SpreadsheetApp.openById(HOJA_ID) : SpreadsheetApp.getActiveSpreadsheet();
  const sh = ss.getSheetByName("Reclamos") || ss.insertSheet("Reclamos", 0);
  if (sh.getLastRow() === 0) { sh.appendRow(ENCABEZADO); sh.setFrozenRows(1); sh.getRange(1, 1, 1, ENCABEZADO.length).setFontWeight("bold"); }
  return sh;
}

function diasHabiles(desde, n) {
  const d = new Date(desde);
  while (n > 0) { d.setDate(d.getDate() + 1); const w = d.getDay(); if (w !== 0 && w !== 6) n--; }
  return d;
}

function json(o) { return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON); }

// Ejecuta esta función una vez desde el editor para dar permisos y crear la pestaña "Reclamos".
function preparar() { hoja(); }
