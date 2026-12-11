// Lee la tasa oficial del dólar y su "fecha valor" de la portada de bcv.org.ve.
// Está separado del servidor para poder probarlo sin red (ver parse.test.ts).

export type TasaBcv = { valor: number; fecha: string };

export function leerTasaBcv(html: string): TasaBcv {
  const bloque = html.match(/id="dolar"[\s\S]*?<strong[^>]*>\s*([0-9.,]+)\s*<\/strong>/);
  if (!bloque) throw new Error('No se encontró el bloque del dólar en la página del BCV');
  // El BCV escribe "939,55810000": coma decimal, punto de miles si lo hubiera.
  const valor = Number(bloque[1].replace(/\./g, '').replace(',', '.'));
  if (!Number.isFinite(valor) || valor <= 0) throw new Error(`Tasa no válida: ${bloque[1]}`);

  const fecha = html.match(/date-display-single"?[^>]*content="(\d{4}-\d{2}-\d{2})T|content="(\d{4}-\d{2}-\d{2})T[^"]*"[^>]*date-display-single/);
  const iso = fecha?.[1] ?? fecha?.[2];
  if (!iso) throw new Error('No se encontró la fecha valor en la página del BCV');
  return { valor: Math.round(valor * 10000) / 10000, fecha: iso };
}
