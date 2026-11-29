// Recibe los formularios de vizius-x.es desde su servidor y te los envía por correo.
// Se pega en un proyecto de https://script.google.com (pasos en server/CORREO.md).

const DESTINO = 'vicencviu@gmail.com' // fijo: nadie puede usar el script para escribir a otros

function doPost(event) {
  // La frase se guarda en «Propiedades del script», no en este código.
  const secret = PropertiesService.getScriptProperties().getProperty('SECRETO')
  let message
  try {
    message = JSON.parse(event.postData.contents)
  } catch (error) {
    return reply(false)
  }
  if (!secret || message.secret !== secret) return reply(false)

  MailApp.sendEmail({
    to: DESTINO,
    subject: String(message.subject).slice(0, 200),
    body: String(message.body).slice(0, 5000),
    replyTo: String(message.replyTo).slice(0, 120), // «Responder» escribe a quien rellenó el formulario
    name: 'vizius-x.es',
  })
  return reply(true)
}

function reply(ok) {
  return ContentService.createTextOutput(JSON.stringify({ ok: ok })).setMimeType(ContentService.MimeType.JSON)
}
