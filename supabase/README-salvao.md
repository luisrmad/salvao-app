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
3. Subir la función de la tasa y su secreto (inventa una clave larga al azar):
   ```bash
   npx supabase secrets set CRON_SECRET=<clave-larga-al-azar>
   npx supabase functions deploy tasa-bcv --no-verify-jwt
   ```
4. En el SQL Editor del proyecto, guardar en Vault la URL y el mismo secreto, y programar la tarea:
   ```sql
   select vault.create_secret('https://<ref-del-proyecto>.supabase.co', 'project_url');
   select vault.create_secret('<clave-larga-al-azar>', 'cron_secret');
   select public.programar_tasa_bcv();
   ```
5. Hacer admin a las personas del equipo (después de que entren una vez a la app):
   ```sql
   update public.perfiles set es_admin = true where id = (select id from auth.users where email = 'correo@salvao...');
   ```
6. Autenticación (Authentication → Providers): dejar **Email** activo con código de 6 dígitos (plantilla con `{{ .Token }}`), y activar **Google** y **Apple** cuando estén las credenciales. Configurar un SMTP propio (por ejemplo Resend) antes de lanzar: el correo que trae Supabase de fábrica solo manda unos pocos mensajes por hora.
7. Poner las claves públicas en la app (`EXPO_PUBLIC_SUPABASE_URL` y `EXPO_PUBLIC_SUPABASE_ANON_KEY` en `.env`). **Nunca** pongas la `service_role` en la app ni en la web.

## Pendiente a propósito

- **Verificación del teléfono por WhatsApp:** apagada para el lanzamiento. Mientras esté apagada, Pana invita pana no paga créditos (`config.referidos_requieren_telefono = true`), para que nadie haga trampa creando cuentas con correos nuevos.
- **Panel de administración:** las funciones existen (`aprobar_solicitud`, `confirmar_pago_estado_cuenta`, `cambiar_estado_local`, `registrar_tasa_manual`); falta la pantalla.
