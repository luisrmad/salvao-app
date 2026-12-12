// node --experimental-strip-types supabase/functions/tasa-bcv/parse.test.ts
import assert from 'node:assert/strict';
import { leerTasaBcv } from './parse.ts';

// Fragmento real de bcv.org.ve (11/12/2026).
const html = `
<div id="dolar" class="col-sm-12 col-xs-12 ">
  <div class="field-content"><div class="row recuadrotsmc">
    <div class="col-sm-6 col-xs-6"><span> USD</span></div>
    <div class="col-sm-6 col-xs-6 centrado textp"> <strong class="strong-tb">939,55810000</strong>  </div>
  </div></div>
</div>
<span property="dc:date" datatype="xsd:dateTime" content="2026-12-15T00:00:00-04:00" class="date-display-single">Martes, 15 Diciembre  2026</span>`;

assert.deepEqual(leerTasaBcv(html), { valor: 939.5581, fecha: '2026-12-15' });
assert.deepEqual(leerTasaBcv(html.replace('939,55810000', '1.039,50000000')), { valor: 1039.5, fecha: '2026-12-15' });
assert.throws(() => leerTasaBcv('<html>sin tasa</html>'), /bloque del dólar/);
assert.throws(() => leerTasaBcv(html.replace(/content="[^"]*"/, '')), /fecha valor/);
console.log('parse.test.ts: 4 pruebas OK');
