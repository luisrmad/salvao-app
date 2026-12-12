// Función programada: busca la tasa oficial del BCV y la guarda en `tasas_bcv`.
// La llama pg_cron varias veces al día (ver supabase/README-salvao.md).
// Solo responde si recibe el secreto `cron_secret` del Vault (lo manda pg_cron),
// así nadie más puede dispararla. La comparación la hace la base de datos.
import { createClient } from 'jsr:@supabase/supabase-js@2';

import { INTERMEDIA_BCV } from './ca.ts';
import { leerTasaBcv } from './parse.ts';

const URL_BCV = 'https://www.bcv.org.ve/';

Deno.serve(async (req) => {
  const supabase = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!, {
    auth: { persistSession: false },
  });
  const recibido = req.headers.get('x-cron-secret') ?? '';
  const { data: valido } = recibido
    ? await supabase.rpc('cron_secreto_valido', { p_secreto: recibido })
    : { data: false };
  if (valido !== true) {
    return new Response('No autorizado', { status: 401 });
  }

  try {
    // El servidor del BCV no envía su certificado intermedio, así que lo
    // agregamos nosotros (ver ca.ts). BCV_CA_PEM permite cambiarlo sin redeploy.
    const client = Deno.createHttpClient({ caCerts: [Deno.env.get('BCV_CA_PEM') ?? INTERMEDIA_BCV] });
    const res = await fetch(URL_BCV, {
      headers: { 'user-agent': 'Salvao/1.0 (tasa oficial)' },
      signal: AbortSignal.timeout(20000),
      client,
    });
    if (!res.ok) throw new Error(`El BCV respondió ${res.status}`);
    const tasa = leerTasaBcv(await res.text());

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
