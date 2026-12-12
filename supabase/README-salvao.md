# Backend de Salvao (Supabase)

Todo el backend vive en esta carpeta: la base de datos (`migrations/`), las pruebas (`tests/`) y la función que trae la tasa BCV (`functions/tasa-bcv`).

## Cómo está pensado

- **La app y la web solo leen** a través de reglas de seguridad de la base de datos (Row Level Security). Cada cliente ve solo sus órdenes; cada local ve solo lo suyo; nadie sin cuenta ve datos bancarios.
- **Todo lo que mueve dinero, inventario o estados pasa por funciones del servidor** (`reservar`, `reportar_pago`, `confirmar_pago`, `validar_codigo`, `entregar`, `publicar`...). Los precios, el crédito de referidos y el monto en bolívares los calcula siempre el servidor; la app no puede mandar un precio.
- **Código de retiro:** 4 números aleatorios, únicos entre las órdenes pagadas del local. Tras 5 intentos fallidos seguidos, la validación del local se bloquea 10 minutos.
- **Plan aliado:** los números (15%, $4,99/mes, $49/año, 3 días para pagar, 10 minutos de apartado) están en la tabla `config`. Se cambian ahí, sin tocar código.
- **Estados de cuenta:** se cierran solos cada noche según el ciclo del local (cada 15 días o cada mes). Si un estado de cuenta vence sin pagar, el local queda `oculto_por_pago` y deja de aparecer en la app hasta que un admin confirma el pago.
- **Tasa BCV:** la función `tasa-bcv` lee la tasa oficial de bcv.org.ve varias veces al día y la guarda con su fecha valor. Si la lectura salta más de 30% contra la anterior, se rechaza y un admin la carga a mano con `registrar_tasa_manual`.

## Probar en tu computadora

Necesitas Docker.

```bash
npx supabase start        # levanta la base de datos local
npx supabase db reset     # aplica todas las migraciones desde cero
npx supabase test db      # corre las pruebas (tests/*.sql)
node --experimental-strip-types supabase/functions/tasa-bcv/parse.test.ts
```

## Poner en marcha el proyecto real (una sola vez)

1. Crear el proyecto en [supabase.com](https://supabase.com) con la cuenta de Salvao. Región recomendada: la más cercana a Venezuela (por ejemplo, us-east-1).
2. Enlazar y subir la base de datos:
   ```bash
   npx supabase login
   npx supabase link --project-ref <ref-del-proyecto>
   npx supabase db push
   ```
3. Subir la función de la tasa (sin verificación JWT: la protege el secreto del Vault):
   ```bash
   npx supabase functions deploy tasa-bcv --no-verify-jwt
   ```
4. En el SQL Editor del proyecto, crear los secretos del Vault (el `cron_secret` se genera al azar dentro de la base, nadie tiene que copiarlo) y programar la tarea:
   ```sql
   select public.preparar_secretos_cron('https://<ref-del-proyecto>.supabase.co');
   select public.programar_tasa_bcv();
   ```
5. Hacer admin a las personas del equipo (después de que entren una vez a la app o al panel). Se hace a mano a propósito, para que nadie pueda volverse admin desde la web:
   ```sql
   update public.perfiles set es_admin = true where id = (select id from auth.users where email = 'correo@salvao...');
   ```
6. Autenticación (Authentication → Providers): dejar **Email** activo con código de 6 dígitos y activar **Google** y **Apple** cuando estén las credenciales. En Authentication → Email Templates, pegar el contenido de `supabase/templates/codigo.html` en las plantillas **Magic Link** y **Confirm signup** (si no, el correo llega con un enlace en vez del código). Configurar un SMTP propio (por ejemplo Resend o Brevo; el Gmail de Salvao sirve para empezar) antes de lanzar: el correo que trae Supabase de fábrica solo manda unos pocos mensajes por hora.
7. Cargar los datos de cobro de Salvao (los ven solo los locales aliados, en su estado de cuenta) y el WhatsApp de soporte:
   ```sql
   update public.config set
     salvao_pago_movil_banco = '<banco>', salvao_pago_movil_telefono = '<teléfono>',
     salvao_pago_movil_rif = '<RIF>', salvao_zelle_correo = '<correo zelle>',
     salvao_titular = '<titular>', soporte_whatsapp = '<+58...>';
   ```
   Dejar `referidos_activos = false` mientras no haya beneficio por invitar panas.
8. Poner las claves públicas en la app (`EXPO_PUBLIC_SUPABASE_URL` y `EXPO_PUBLIC_SUPABASE_ANON_KEY` en `.env`). **Nunca** pongas la `service_role` en la app ni en la web.

## Panel de administración (`/admin`)

Es parte de la misma web del panel. Sirve para aprobar solicitudes de locales, confirmar los pagos de sus estados de cuenta, suspender o reactivar locales, cargar la tasa BCV a mano, decidir reportes que un local mandó a revisión, moderar reseñas denunciadas y reiniciar el segundo factor de otra persona del equipo.

- **Segundo factor obligatorio:** además del código del correo, cada admin usa una app de autenticación (Google Authenticator u otra). La primera vez que entra, la web le muestra un QR para configurarla. El servidor exige ese segundo factor (sesión `aal2`) en todo lo de admin, incluidas las reglas de lectura: sin él, un admin ve lo mismo que cualquier usuario.
- En el proyecto real, revisar en Authentication → Multi-Factor que **Authenticator app (TOTP)** esté activado.
- Conviene que haya al menos dos admins, para que uno pueda reiniciar el segundo factor del otro si pierde el teléfono.
- En desarrollo local, `seed.sql` crea `admin@ejemplo.com`.

## Publicar el panel web de los comercios

El panel vive en la misma app, en las rutas `/comercio` (y `/aliado` para pedir unirse). Se exporta como sitio estático:

```bash
npx expo export --platform web   # genera la carpeta dist/
```

`dist/` se sube a cualquier hosting estático (Vercel, Netlify, Cloudflare Pages). Hay que configurarlo como SPA: toda ruta que no sea un archivo debe servir `index.html`. Las variables `EXPO_PUBLIC_*` se ponen en el hosting antes de exportar. El dominio no hace falta para desarrollar; se conecta cuando se vaya a lanzar.

## Pendiente a propósito

- **Verificación del teléfono por WhatsApp:** no se usa al lanzar (cada código cuesta). El acceso es con código al correo.
- **Pana invita pana:** al lanzar es solo un botón para compartir la app, sin beneficio. El crédito por referidos está apagado con `config.referidos_activos = false`; si algún día se activa, conviene encenderlo junto con la verificación del teléfono para evitar trampas con correos nuevos.
- **Aviso por WhatsApp al comercio cuando entra un pago:** no está hecho. El panel avisa con sonido, notificación del navegador y contador en la pestaña.

## Web publicada (panel de comercios y de administración)

- Se publica en Cloudflare Pages (proyecto `salvao`, cuenta con el Gmail de Salvao): https://salvao.pages.dev
- Comando de build: `npm run build:web` (exporta con Expo y renombra `assets/node_modules` a `assets/vendor`, porque Cloudflare Pages no publica carpetas `node_modules`), carpeta de salida `dist`. Toma los valores públicos de `.env.production`.
- `public/_redirects` hace que rutas como `/comercio` o `/admin` funcionen al recargar la página.
- Cada commit en la rama de producción configurada en Cloudflare se publica solo.
