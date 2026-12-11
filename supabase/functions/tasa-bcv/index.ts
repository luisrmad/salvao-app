// Función programada: busca la tasa oficial del BCV y la guarda en `tasas_bcv`.
// La llama pg_cron varias veces al día (ver supabase/README-salvao.md).
// Solo responde si recibe el secreto CRON_SECRET, así nadie más puede dispararla.
import { createClient } from 'jsr:@supabase/supabase-js@2';

import { leerTasaBcv } from './parse.ts';

const URL_BCV = 'https://www.bcv.org.ve/';

function iguales(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return diff === 0;
}

Deno.serve(async (req) => {
  const secreto = Deno.env.get('CRON_SECRET');
  const recibido = req.headers.get('x-cron-secret') ?? '';
  if (!secreto || !iguales(recibido, secreto)) {
    return new Response('No autorizado', { status: 401 });
  }

  try {
    // El certificado del BCV a veces viene sin la cadena intermedia. Si pasa,
    // se puede cargar la intermedia en el secreto BCV_CA_PEM.
    const ca = Deno.env.get('BCV_CA_PEM');
    const client = ca ? Deno.createHttpClient({ caCerts: [ca] }) : undefined;
    const res = await fetch(URL_BCV, {
      headers: { 'user-agent': 'Salvao/1.0 (tasa oficial)' },
      signal: AbortSignal.timeout(20000),
      ...(client ? { client } : {}),
    });
    if (!res.ok) throw new Error(`El BCV respondió ${res.status}`);
    const tasa = leerTasaBcv(await res.text());

    const supabase = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!, {
      auth: { persistSession: false },
    });
    const { error } = await supabase.rpc('guardar_tasa_bcv', {
      p_fecha: tasa.fecha,
      p_valor: tasa.valor,
      p_fuente: URL_BCV,
    });
    if (error) throw new Error(error.message);
    return Response.json({ ok: true, ...tasa });
  } catch (e) {
    console.error('tasa-bcv:', e);
    return Response.json({ ok: false, error: String(e) }, { status: 502 });
  }
});
