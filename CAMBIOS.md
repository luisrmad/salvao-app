# Registro de cambios de Salvao

Cada cambio que se haga en la app se anota aquí: fecha, qué cambió, en qué archivos y por qué. Lo más reciente va arriba.

---

## 2026-12-12: Panel de administración para el equipo de Salvao

- **Qué cambió:**
  - **Nueva sección web `/admin`:** inicio con lo pendiente y la tasa BCV (con carga a mano), solicitudes de locales (aprobar con categoría y dirección, o rechazar), pagos de locales (confirmar pagos reportados o marcar como pagado), locales (suspender o reactivar, deuda y entregas de 30 días), reportes y reseñas que un local mandó a revisión, y equipo.
  - **Segundo factor obligatorio para admins:** además del código del correo, una app de autenticación (Google Authenticator). El servidor lo exige en todo lo de admin, también en las reglas de lectura.
  - Un admin puede reiniciar el segundo factor de otro (por si pierde el teléfono), nunca el suyo.
  - La tasa cargada a mano ya no se rechaza si cambia más de 30% (ese control queda solo para la lectura automática).
  - Mensajes más claros cuando se piden códigos muy seguidos o el código es incorrecto.
- **Archivos nuevos:** `supabase/migrations/20261211000009_admin.sql`, `src/lib/admin.ts`, `src/app/admin/*`, `src/components/admin-menu.tsx`, `src/components/admin-ui.tsx`, `src/components/segundo-factor.tsx`.
- **Archivos modificados:** `src/app/_layout.tsx`, `src/app/aliado/acceso.tsx`, `src/components/comercio-ui.tsx`, `src/lib/supabase.ts`, `src/lib/database.types.ts`, `supabase/config.jsonc` (TOTP activado), `supabase/seed.sql` (admin de ejemplo), pruebas y README.
- **Por qué:** Andrea eligió hacer la administración en la web, con segundo factor, en vez de dentro de la app del cliente.
- **Verificación:** `npx tsc --noEmit` y `npx expo lint` sin errores; `npx supabase test db` 64/64; prueba en navegador de todo el flujo de admin, en computadora y teléfono.

---

## 2026-12-11: Backend en Supabase, app del cliente conectada y panel web de los comercios

- **Qué cambió:**
  - **Backend (carpeta `supabase/`):** base de datos con reglas de seguridad por fila, funciones del servidor para todo lo que mueve dinero o estados, 55 pruebas automáticas y la función `tasa-bcv` que trae la tasa oficial varias veces al día. Detalles en `supabase/README-salvao.md`.
  - **App del cliente:** acceso con código de 6 dígitos al correo, reservas, pago, ticket con los 4 números, reseñas, reportes con foto, borrar cuenta y las pantallas que faltaban, todo con datos reales.
  - **Panel web de los comercios (`/comercio`):** órdenes en tiempo real (con sonido y notificación del navegador cuando entra un pago), confirmar o rechazar pagos, validar el código de 4 dígitos, publicar cajas, ventas, reseñas, reportes, estado de cuenta con los datos para pagarle a Salvao y "Mi local". En computadora usa barra lateral; en el teléfono, barra de abajo.
  - **Pana invita pana sin beneficio:** queda solo el botón para compartir la app. El código de pana se esconde mientras `config.referidos_activos` esté apagado.
  - Se borraron los datos de prueba en memoria (`src/app-state.tsx`, `src/comercio-data.ts`, `src/comercio-state.tsx`); todo viene ahora de la base de datos (`src/lib/`).
  - `app.json`: la web se exporta como sitio estático (`"output": "single"`), para poder alojar el panel en cualquier hosting.
- **Por qué:** Andrea pidió una app real y segura para comercios y clientes reales, con tasa BCV al día y panel web para los comercios. Al lanzar no habrá verificación por WhatsApp ni beneficio por referidos.
- **Pendiente:** pantalla de administración (aprobar locales, confirmar pagos de estados de cuenta, cargar la tasa a mano); crear el proyecto real de Supabase con la cuenta de Salvao; color del logo por confirmar.
- **Verificación:** `npx tsc --noEmit` y `npx expo lint` sin errores; `npx supabase test db` 55/55; prueba en navegador del panel completo, incluida la entrega con el código de 4 dígitos.

---

## 2026-12-11: Sin Zinli, nuevo Plan aliado y código de retiro sin QR

- **Qué cambió:**
  - **Zinli fuera:** los métodos de pago son solo Pago Móvil y Zelle (pagar, detalle de caja, Únete como aliado y datos de ejemplo del panel).
  - **Plan aliado:** 15% de comisión por caja vendida + membresía de $4,99 al mes o $49 al año. El local elige si recibe el estado de cuenta cada 15 días o cada mes, tiene 3 días para pagar y, si no paga, su local deja de aparecer en la app (antes decía que se pausaban las cajas). En "Únete como aliado" el local elige membresía y ciclo de cobro.
  - **Todos los números del plan están en un solo archivo nuevo, `src/plan.ts`** (comisión, membresías, ciclos, días para pagar).
  - **Ticket sin QR:** el ticket del cliente muestra los 4 números del código de retiro en grande. Se quitó la dependencia `react-native-qrcode-svg`.
- **Archivos nuevos:** `src/plan.ts`.
- **Archivos modificados:** `src/app-state.tsx`, `src/comercio-data.ts`, `src/app/pagar.tsx`, `src/app/caja/[id].tsx`, `src/app/aliado/index.tsx`, `src/app/comercio/estado-cuenta.tsx`, `src/app/comercio/(tabs)/ventas.tsx`, `src/app/comercio/(tabs)/publicar.tsx`, `src/app/(tabs)/ticket.tsx`, `package.json`, `package-lock.json`.
- **Por qué:** decisiones de Andrea del 11/12: Zinli se descartó en noviembre; el precio final del plan es $4,99/mes o $49/año; los comercios trabajan en computadora, así que no tienen cómo escanear un QR y la entrega se valida con los 4 números.
- **Pendiente:** el código de retiro hoy reutiliza los 4 últimos dígitos de la referencia de pago. Con el backend pasa a ser un código aleatorio propio de cada orden, único entre las órdenes abiertas del local, con bloqueo tras 5 intentos fallidos.
- **Verificación:** `npx tsc --noEmit` y `npx expo lint` sin errores.

---

## 2026-11-26: Preparar el repositorio para subirlo a GitHub

- **Qué cambió:** se reforzó el `.gitignore` para que nunca se suban archivos `.env` ni `.env.*` (salvo un `.env.example`) ni los ajustes locales de Claude Code (`.claude/settings.local.json`). Se hizo commit en la rama `dev` de todo el trabajo pendiente (modo comercio, aliado, tema, este registro). Se instaló la herramienta `gh` de GitHub en la Mac para crear el repositorio remoto.
- **Archivos modificados:** `.gitignore`, `CAMBIOS.md`.
- **Repositorio:** creado privado en https://github.com/luisrmad/salvao-app (al principio se llamó `salvao` y se renombró a pedido de Luis), con remoto `origin`; se subieron las ramas `main` (por defecto) y `dev`.
- **Por qué:** Luis pidió crear un repositorio en GitHub para la app. Antes de subir el código se revisó que no hubiera secretos: no hay archivos `.env` ni claves en el proyecto.

---

## 2026-11-22: Nuevo color del logotipo "salvao"

- **Qué cambió:** las letras del logotipo "salvao" pasan de coral `#E8505B` a `#9C2C28`. Se cambió el color `coralLogo` del tema, que usan el logo de la bienvenida y el de la cabecera de Explorar.
- **Archivos modificados:** `src/theme.ts`.
- **Por qué:** Luis pidió cambiar el color de las letras de "salvao" a `#9C2C28`.
- **Nota:** el logo de las pantallas del comercio ("Únete como aliado" y acceso al panel) va sobre fondo marrón y se dejó en rosado `#FF8A8F`, porque `#9C2C28` casi no se ve sobre ese marrón. Está en `src/components/comercio-ui.tsx` si se quiere cambiar también.

---

## 2026-11-22: Se quita el escáner de código QR del panel del comercio

- **Qué cambió:** se eliminó la pantalla de escanear ticket. En Órdenes, la tarjeta grande ahora es "Validar entrega" y lleva directo a escribir los 4 números del ticket; se quitó el enlace "¿No lee el QR?". En "Entrega lista", el botón "Escanear el siguiente" pasó a "Validar otro código". La pestaña Órdenes usa un ícono de lista en vez del de QR, y el texto de validar código ya no menciona el QR.
- **Archivos eliminados:** `src/app/comercio/escanear.tsx`.
- **Archivos modificados:** `src/app/comercio/(tabs)/ordenes.tsx`, `src/app/comercio/entrega/[codigo].tsx`, `src/app/comercio/codigo.tsx`, `src/components/comercio-tab-bar.tsx`, `src/components/comercio-ui.tsx`.
- **Por qué:** Luis pidió quitar lo del código QR por ahora. La entrega se valida solo con el código de 4 números. El QR del ticket del cliente sigue en la app del consumidor.
- **Verificación:** `npx tsc --noEmit` sin errores y ESLint sin problemas en las reglas de código.

---

## 2026-11-22: Pantallas del modo comercio con datos de ejemplo

- **Qué cambió:** se construyó el lado del comercio (el local que publica y vende su merma), siguiendo los bocetos K01–K13 y el componente "Menú del comercio":
  - **Registro y acceso:** "Únete como aliado" con beneficios, plan (15% por caja + $7 al mes) y formulario (K01); "¡Recibimos tu solicitud!" con los próximos pasos (K02); acceso al panel con el correo del local y un código de 6 dígitos, sin contraseña (K03). En la prueba cualquier código de 6 números sirve.
  - **Panel con barra inferior propia** (Publicar, Órdenes, Ventas, Reseñas), en marrón, con un contador de órdenes pendientes.
  - **Publicar (K04):** vendidas hoy y por entregar, plantillas de caja (y crear una nueva), nombre, cantidad con +/−, precio en vitrina vs. precio Salvao con el descuento calculado, horario hoy/mañana, descripción (máx. 200) y el cálculo "Si vendes las N" con la comisión. El botón publica o actualiza la cantidad del día.
  - **Órdenes (K05):** escanear ticket, escribir el código, reportes de clientes, pagos por confirmar, pagadas por entregar, entregadas y pagos no encontrados.
  - **Confirmar pago (K06):** monto exacto en Bs con la tasa BCV para Pago Móvil y en dólares para Zelle/Zinli, referencia, datos del cliente; "Pago recibido" o "No lo encuentro".
  - **Escanear (simulado), validar con código (K09), entrega lista (K07) y ticket ya usado (K08):** el código se valida contra las órdenes del local; solo se entregan órdenes pagadas y un ticket no se puede usar dos veces.
  - **Ventas (K10):** hoy/semana/mes, gráfico de cajas vendidas, cobros por método, publicadas vs. vendidas por caja (para ver qué caja deja más merma), no retiradas y sin vender.
  - **Estado de cuenta (K11):** quincena cerrada y en curso, comisión, mensualidad, créditos de referidos, pagar a Salvao por Pago Móvil o Zelle.
  - **Reseñas (K12):** promedio y distribución, filtros (todas, sin responder, 1–3★), responder y reportar con pulsación larga.
  - **Reporte de un cliente (K13):** reponer la caja mañana, devolver el dinero o pedir que Salvao revise.
  - **Entradas al modo comercio:** el enlace "Únete como aliado" de la bienvenida y, en Perfil, "Registra tu negocio" y la nueva opción "Entrar al panel de mi local". El botón de cuenta del panel permite ver el estado de cuenta o salir del panel.
- **Archivos nuevos:** `src/comercio-data.ts`, `src/comercio-state.tsx`, `src/components/comercio-ui.tsx`, `src/components/comercio-tab-bar.tsx`, `src/app/aliado/index.tsx`, `src/app/aliado/enviada.tsx`, `src/app/aliado/acceso.tsx`, `src/app/comercio/(tabs)/_layout.tsx`, `publicar.tsx`, `ordenes.tsx`, `ventas.tsx`, `resenas.tsx`, `src/app/comercio/pago/[codigo].tsx`, `escanear.tsx`, `codigo.tsx`, `entrega/[codigo].tsx`, `ticket-usado/[codigo].tsx`, `estado-cuenta.tsx`, `reporte/[id].tsx`.
- **Archivos modificados:** `src/app/_layout.tsx` (se agrega `ComercioProvider`), `src/app/index.tsx` (enlace a "Únete como aliado"), `src/app/(tabs)/perfil.tsx` (enlaces al registro y al panel).
- **Por qué:** Luis pidió implementar las pantallas que ven los comercios. Se siguió el plan técnico (una sola app con modo consumidor y modo comercio) y el flujo A de pagos (el cliente paga directo al local y el local confirma). Todo usa datos de ejemplo y estado en memoria; no hay cuentas, servidor ni cámara todavía.
- **Decisiones y pendientes:**
  - El escáner de QR es simulado: no se pudo instalar `expo-camera` desde aquí (sin red). Para usar la cámara real basta con `npx expo install expo-camera` y cambiar `src/app/comercio/escanear.tsx`; Expo Go ya trae ese módulo.
  - Para Zelle y Zinli el monto a buscar se muestra en dólares, no en Bs (punto 2 de la revisión de bocetos).
  - El plan 15% + $7 al mes se tomó de K01 y está en `COMISION` y `MENSUALIDAD` de `src/comercio-data.ts`; sigue pendiente de confirmar entre los socios.
  - Siguen sin resolverse varias sucursales, roles del equipo y el teléfono del que paga (puntos 4 y 6 de la revisión).
  - Verificación: `npx tsc --noEmit` sin errores y ESLint sin problemas en las reglas de código. No se pudo probar en un iPhone desde aquí.

---

## 2026-11-13: Se crea este registro

- **Qué cambió:** se agregó este archivo, `CAMBIOS.md`.
- **Archivos:** `CAMBIOS.md` (nuevo).
- **Por qué:** Luis pidió llevar un registro detallado de todos los cambios que se hagan en la app de ahora en adelante.
- **Nota:** el mismo día se hizo un esquema de lo que falta por implementar (documento aparte, fuera de la app). No se cambió código.

---

## Historial anterior (reconstruido desde git)

Las entradas siguientes se reconstruyeron a partir del historial del repositorio el 13 de noviembre de 2026. Las fechas y los archivos salen de los commits; el "por qué" se deduce del mensaje del commit y del contexto del proyecto.

### 2026-11-07: Front del consumidor con datos de ejemplo (commit `86be499`)

- **Qué cambió:** se construyó el front del consumidor para iPhone siguiendo los bocetos v2: bienvenida, explorar, mapa (Apple Maps), perfil del local, detalle de caja, reservar, pagar (Pago Móvil, Zelle, Zinli con temporizador de 10 minutos), verificando pago (simulado), ticket con QR, mis cajas, favoritos y perfil. Se agregó la barra inferior propia, los colores y tipografías de la marca (Rubik y Plus Jakarta Sans), la mascota y un estado en memoria para favoritos y órdenes. Se quitaron las pantallas y componentes de la plantilla de Expo.
- **Archivos nuevos:** `src/data.ts`, `src/app-state.tsx`, `src/theme.ts`, `src/app/index.tsx` (reescrito), `src/app/reservar.tsx`, `src/app/pagar.tsx`, `src/app/verificando.tsx`, `src/app/caja/[id].tsx`, `src/app/(tabs)/_layout.tsx`, `src/app/(tabs)/explorar.tsx`, `favoritos.tsx`, `mis-cajas.tsx`, `perfil.tsx`, `ticket.tsx`, `mapa.tsx`, `local/[id].tsx`, `src/components/ui.tsx`, `tab-bar.tsx`, `paso-header.tsx`, `chiguire.tsx`, `brand-icons.tsx`.
- **Archivos modificados:** `src/app/_layout.tsx`, `app.json`, `package.json`, `package-lock.json`, `README.md`.
- **Archivos eliminados:** `scripts/reset-project.js`, `src/app/explore.tsx`, `src/components/animated-icon*`, `app-tabs*`, `external-link.tsx`, `hint-row.tsx`, `themed-text.tsx`, `themed-view.tsx`, `ui/collapsible.tsx`, `web-badge.tsx`, `src/constants/theme.ts`, `src/global.css`, `src/hooks/*`.
- **Dependencias agregadas:** fuentes de Google (Rubik, Plus Jakarta Sans), `expo-clipboard`, `lucide-react-native`, `react-native-maps`, `react-native-qrcode-svg`, `react-native-svg`.
- **Por qué:** tener un front de prueba navegable en iPhone (con Expo Go) para validar los bocetos antes de construir el backend. Todo usa datos de ejemplo; no hay cuentas, pagos ni servidor.

### 2026-11-03: Nombre de la app y ESLint (commit `ee781e6`)

- **Qué cambió:** se configuró el nombre "Salvao" en la app y se agregó ESLint.
- **Archivos:** `app.json`, `eslint.config.js` (nuevo), `package.json`, `package-lock.json`.
- **Por qué:** dejar el proyecto identificado como Salvao y con revisión de código automática.

### 2026-11-03: Proyecto inicial (commit `2d2475b`)

- **Qué cambió:** se creó el proyecto con la plantilla de Expo (Expo Router, TypeScript).
- **Archivos:** estructura base de la plantilla (`app.json`, `package.json`, `AGENTS.md`, `README.md`, `assets/`, `src/`).
- **Por qué:** punto de partida de la app, siguiendo la recomendación del plan técnico (React Native + Expo).
