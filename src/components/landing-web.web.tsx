// Página principal de salvao en la web (solo web: usa HTML y CSS directamente).
// La compra es solo por la app (App Store y Google Play); la web es informativa
// y la usan los comercios (panel) y el equipo (admin).
import {
  Fraunces_600SemiBold,
  Fraunces_600SemiBold_Italic,
  Fraunces_900Black,
  Fraunces_900Black_Italic,
} from '@expo-google-fonts/fraunces';
import { router } from 'expo-router';
import { useFonts } from 'expo-font';
import { useRef } from 'react';

import { COMISION, DIAS_PARA_PAGAR, MEMBRESIA, precioMembresia, RIF, SOPORTE } from '@/plan';

const ANTOJOS = [
  'Cachitos',
  'Golfeados',
  'Pan de jamón',
  'Pastelitos',
  'Tequeños',
  'Quesillo',
  'Pan campesino',
  'Cafecito',
  'Torta tres leches',
  'Empanadas',
  'Acemitas',
  'Bombas de crema',
];

const PASOS = [
  {
    n: '01',
    titulo: 'Elige tu caja',
    texto:
      'Panaderías, cafés y restaurantes cerca de ti publican sus cajas sorpresa con el precio y la hora de retiro. Antes de comprar ya sabes cuándo pasar.',
    emoji: '🥐',
  },
  {
    n: '02',
    titulo: 'Paga directo al local',
    texto: 'Por Pago Móvil o Zelle, a precio de rescate. Sin intermediarios con tu dinero.',
    emoji: '📲',
  },
  {
    n: '03',
    titulo: 'Retira y disfruta',
    texto: 'Vas al local en la hora de retiro que viste al elegir, dices tu código de 4 dígitos y te llevas tu caja.',
    emoji: '🛍️',
  },
];

const CAJAS = [
  {
    local: 'Panadería La Esquina',
    zona: 'Retiro hoy 6:00 a 7:00 pm',
    caja: 'Caja de panadería',
    precio: '$3.99',
    antes: '$12.00',
    emoji: '🥐',
    fondo: '#FFE3A8',
  },
  {
    local: 'Café del Ávila',
    zona: 'Retiro hoy 5:30 a 6:30 pm',
    caja: 'Caja dulce',
    precio: '$4.50',
    antes: '$13.00',
    emoji: '🍰',
    fondo: '#FCE6E4',
  },
  {
    local: 'Cocina Criolla',
    zona: 'Retiro hoy 3:00 a 4:00 pm',
    caja: 'Caja de almuerzo',
    precio: '$5.99',
    antes: '$16.00',
    emoji: '🥘',
    fondo: '#E3F0E6',
  },
];

const PREGUNTAS = [
  {
    p: '¿Qué trae una caja?',
    r: 'Es una sorpresa: lo que el local no vendió ese día y sigue estando bueno. Antes de comprar ya ves el local, el precio y la hora de retiro.',
  },
  {
    p: '¿Cómo pago?',
    r: 'Le pagas directo al local por Pago Móvil o Zelle desde la app. El local confirma tu pago y te aparece el código para retirar.',
  },
  {
    p: '¿Cuándo sale la app?',
    r: 'Muy pronto en App Store y Google Play. Estamos sumando los primeros locales aliados en Caracas.',
  },
  {
    p: 'Tengo un local, ¿cómo me uno?',
    r: `Registra tu local aquí en la web. Pagas una membresía de ${precioMembresia('mensual')} ${MEMBRESIA.mensual.etiqueta} o ${precioMembresia('anual')} ${MEMBRESIA.anual.etiqueta}, más ${Math.round(COMISION * 100)}% por cada caja vendida.`,
  },
];

function Tiendas({ claro = false }: { claro?: boolean }) {
  return (
    <div className={`tiendas ${claro ? 'claro' : ''}`}>
      <div className="tienda" aria-label="Muy pronto en App Store">
        <svg viewBox="0 0 24 24" width="24" height="24" aria-hidden="true">
          <path
            fill="currentColor"
            d="M16.37 12.6c-.02-2.3 1.88-3.4 1.96-3.46-1.07-1.56-2.73-1.77-3.32-1.8-1.41-.14-2.76.83-3.48.83-.72 0-1.82-.81-3-.79-1.54.02-2.96.9-3.76 2.27-1.6 2.78-.41 6.9 1.15 9.16.76 1.1 1.67 2.34 2.86 2.3 1.15-.05 1.58-.74 2.97-.74 1.38 0 1.77.74 2.98.72 1.23-.02 2.01-1.12 2.76-2.23.87-1.28 1.23-2.52 1.25-2.58-.03-.01-2.4-.92-2.42-3.66zM14.1 5.86c.63-.77 1.06-1.83.94-2.89-.91.04-2.01.61-2.66 1.37-.58.67-1.1 1.76-.96 2.8 1.01.08 2.05-.52 2.68-1.28z"
          />
        </svg>
        <span>
          <small>Muy pronto en</small>
          App Store
        </span>
      </div>
      <div className="tienda" aria-label="Muy pronto en Google Play">
        <svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true">
          <path fill="#34A853" d="M3.6 2.2 13.4 12l-9.8 9.8c-.36-.2-.6-.6-.6-1.07V3.27c0-.47.24-.87.6-1.07z" />
          <path fill="#FBBC04" d="m16.7 15.3-3.3-3.3 3.3-3.3 3.7 2.1c.8.46.8 1.94 0 2.4z" />
          <path fill="#EA4335" d="M13.4 12 3.6 21.8c.3.17.68.2 1.04 0l12.06-6.5z" />
          <path fill="#4285F4" d="M13.4 12 16.7 8.7 4.64 2.2c-.36-.2-.74-.17-1.04 0z" />
        </svg>
        <span>
          <small>Muy pronto en</small>
          Google Play
        </span>
      </div>
    </div>
  );
}

function Telefono() {
  return (
    <div className="telefono-escena" aria-hidden="true">
      <div className="sello-giratorio">
        <svg viewBox="0 0 120 120">
          <defs>
            <path id="circulo" d="M60,60 m-44,0 a44,44 0 1,1 88,0 a44,44 0 1,1 -88,0" />
          </defs>
          <text>
            <textPath href="#circulo" textLength="272" lengthAdjust="spacing">
              COMIDA RESCATADA · SABOR VENEZOLANO ·
            </textPath>
          </text>
        </svg>
        <span>🥖</span>
      </div>
      <div className="sticker sticker-descuento">
        <b>−65%</b>
        <small>precio de rescate</small>
      </div>
      <div className="sticker sticker-codigo">
        <small>Tu código</small>
        <b>4 8 2 7</b>
      </div>
      <div className="telefono">
        <div className="isla" />
        <div className="pantalla">
          <div className="app-top">
            <span className="app-logo">salvao</span>
            <span className="app-ubicacion">📍 Caracas</span>
          </div>
          <div className="app-saludo">
            <small>Hoy cerca de ti</small>
            <b>Cajas por rescatar</b>
          </div>
          <div className="app-chips">
            <span className="activo">Todo</span>
            <span>Panaderías</span>
            <span>Cafés</span>
          </div>
          {CAJAS.map((c) => (
            <div className="app-caja" key={c.local}>
              <div className="app-foto" style={{ background: c.fondo }}>
                {c.emoji}
              </div>
              <div className="app-info">
                <small>{c.local}</small>
                <b>{c.caja}</b>
                <span>{c.zona}</span>
              </div>
              <div className="app-precio">
                <b>{c.precio}</b>
                <s>{c.antes}</s>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

export function LandingWeb() {
  useFonts({ Fraunces_600SemiBold, Fraunces_600SemiBold_Italic, Fraunces_900Black, Fraunces_900Black_Italic });
  const raiz = useRef<HTMLDivElement>(null);
  const ir = (id: string) => raiz.current?.querySelector(`#${id}`)?.scrollIntoView({ behavior: 'smooth' });
  const comision = `${Math.round(COMISION * 100)}%`;

  return (
    <div className="landing" ref={raiz}>
      <style>{CSS}</style>

      <div className="cinta" aria-hidden="true">
        <div className="cinta-pista">
          {[...ANTOJOS, ...ANTOJOS].map((a, i) => (
            <span key={i}>
              {a} <i>✦</i>
            </span>
          ))}
        </div>
      </div>

      <header className="nav contenedor">
        <span className="logo">salvao</span>
        <nav>
          <button className="nav-link" onClick={() => ir('como')}>
            Cómo funciona
          </button>
          <button className="nav-link" onClick={() => ir('comercios')}>
            Para comercios
          </button>
          <button className="nav-link" onClick={() => ir('preguntas')}>
            Preguntas
          </button>
          <button className="btn btn-oscuro btn-chico" onClick={() => router.push('/comercio')}>
            Entrar al panel
          </button>
        </nav>
      </header>

      <section className="hero contenedor">
        <div className="hero-texto">
          <span className="etiqueta">
            <span className="punto" /> Hecho en Caracas
          </span>
          <h1>
            Rescata el <em>sabor</em>
            <br />
            <span className="sin-corte">de Venezuela</span>
          </h1>
          <svg className="garabato" viewBox="0 0 300 24" aria-hidden="true">
            <path d="M4 16 C 60 4, 110 22, 160 12 S 260 6, 296 14" />
          </svg>
          <p className="lead">
            El pan, los dulces y la comida buena que sobra hoy en tu panadería o restaurante favorito, en cajas sorpresa
            a precio de rescate. Tú comes rico, el local recupera y nada se bota.
          </p>
          <Tiendas />
          <ul className="chips">
            <li>Pago Móvil o Zelle</li>
            <li>Retiras con un código</li>
            <li>Menos desperdicio</li>
          </ul>
        </div>
        <Telefono />
      </section>

      <section className="como" id="como">
        <div className="contenedor">
          <span className="kicker">Cómo funciona</span>
          <h2>
            Tres pasos y <em>listo</em>
          </h2>
          <div className="pasos">
            {PASOS.map((p) => (
              <article className="paso" key={p.n}>
                <div className="paso-top">
                  <span className="paso-n">{p.n}</span>
                  <span className="paso-emoji">{p.emoji}</span>
                </div>
                <h3>{p.titulo}</h3>
                <p>{p.texto}</p>
              </article>
            ))}
          </div>
        </div>
      </section>

      <section className="manifiesto">
        <div className="contenedor">
          <p>
            Lo que sobra hoy, <em>alguien lo disfruta hoy.</em>
          </p>
          <div className="manifiesto-emojis" aria-hidden="true">
            <span>🥐</span>
            <span>🥖</span>
            <span>🍰</span>
            <span>☕</span>
            <span>🥟</span>
            <span>🧁</span>
          </div>
        </div>
      </section>

      <section className="comercios contenedor" id="comercios">
        <div className="comercios-card">
          <div className="comercios-texto">
            <span className="kicker claro">Para panaderías, cafés y restaurantes</span>
            <h2>
              Lo que no vendiste hoy, <em>véndelo en Salvao</em>
            </h2>
            <ul className="beneficios">
              <li>Recuperas parte del costo en vez de botar comida buena.</li>
              <li>Gente nueva conoce tu local, tu vitrina y tus precios.</li>
              <li>Tú decides cuántas cajas, el precio y la hora de retiro.</li>
              <li>Panel web para publicar, confirmar pagos y entregar en mostrador.</li>
            </ul>
            <div className="comercios-botones">
              <button className="btn btn-mango" onClick={() => router.push('/aliado')}>
                Registra tu local
              </button>
              <button className="btn btn-linea" onClick={() => router.push('/comercio')}>
                Ya soy aliado: entrar al panel
              </button>
            </div>
          </div>
          <div className="plan">
            <span className="plan-titulo">Plan aliado</span>
            <div className="plan-cifra">
              {precioMembresia('mensual')}
              <small>{MEMBRESIA.mensual.etiqueta}</small>
            </div>
            <p className="plan-alt">
              o {precioMembresia('anual')} {MEMBRESIA.anual.etiqueta}
            </p>
            <div className="plan-linea">
              <b>+ {comision}</b> por cada caja vendida
            </div>
            <p className="plan-nota">
              Tus clientes te pagan directo a ti. Te enviamos el estado de cuenta cada 15 días o cada mes, como
              prefieras, y tienes {DIAS_PARA_PAGAR} días para pagarlo.
            </p>
          </div>
        </div>
      </section>

      <section className="preguntas contenedor" id="preguntas">
        <span className="kicker">Preguntas</span>
        <h2>
          Lo que todos <em>nos preguntan</em>
        </h2>
        <div className="lista-preguntas">
          {PREGUNTAS.map((q) => (
            <details key={q.p}>
              <summary>{q.p}</summary>
              <p>{q.r}</p>
            </details>
          ))}
        </div>
      </section>

      <section className="final contenedor">
        <div className="final-card">
          <h2>
            Muy pronto <em>en tu teléfono</em>
          </h2>
          <p>Estamos preparando la app para iOS y Android. Mientras tanto, los locales ya pueden registrarse.</p>
          <Tiendas claro />
        </div>
      </section>

      <footer className="pie contenedor">
        <span className="logo">salvao</span>
        <div className="pie-links">
          {SOPORTE.correo ? <a href={`mailto:${SOPORTE.correo}`}>{SOPORTE.correo}</a> : null}
          <button onClick={() => router.push('/legal')}>Términos y privacidad</button>
          <button onClick={() => router.push('/aliado')}>Registra tu local</button>
        </div>
        <small>
          © {new Date().getFullYear()} Salvao · Caracas, Venezuela{RIF ? ` · RIF ${RIF}` : ''}
        </small>
      </footer>
    </div>
  );
}

const CSS = `
.landing {
  --crema: #FFF8EC; --crema2: #FFF0DB; --arena: #F3EADD; --marron: #4A2A20; --marron2: #7A5C50;
  --coral: #C93A46; --logo: #9C2C28; --mango: #FFB400; --mango2: #FFE3A8; --rosa: #FCE6E4; --verde: #21703A;
  --serif: 'Fraunces_900Black', Georgia, serif; --serif-i: 'Fraunces_900Black_Italic', Georgia, serif;
  --serif-m: 'Fraunces_600SemiBold', Georgia, serif; --serif-mi: 'Fraunces_600SemiBold_Italic', Georgia, serif;
  --sans: 'PlusJakartaSans_400Regular', system-ui, sans-serif; --sans-b: 'PlusJakartaSans_700Bold', system-ui, sans-serif;
  position: absolute; inset: 0; overflow-y: auto; overflow-x: hidden; overflow-x: clip; scroll-behavior: smooth;
  background: var(--crema); color: var(--marron); font-family: var(--sans); font-size: 16px; line-height: 1.55;
  -webkit-font-smoothing: antialiased;
}
.landing *, .landing *::before, .landing *::after { box-sizing: border-box; }
.landing::before {
  content: ''; position: fixed; inset: 0; pointer-events: none; z-index: 50; opacity: .08; mix-blend-mode: multiply;
  background-image: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='160' height='160'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='.9' numOctaves='3' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23n)'/%3E%3C/svg%3E");
}
.landing h1, .landing h2, .landing h3, .landing p { margin: 0; }
.landing em { font-style: normal; font-family: var(--serif-i); color: var(--coral); }
.landing button { padding: 0; font-size: inherit; cursor: pointer; border: 0; background: none; color: inherit; }
.contenedor { width: 100%; max-width: 1180px; margin: 0 auto; padding: 0 28px; }
.logo { font-family: 'Rubik_900Black', system-ui; font-size: 34px; line-height: 1; color: var(--logo); letter-spacing: -.5px; }

.sin-corte { white-space: nowrap; }
.cinta { position: relative; z-index: 3; background: var(--marron); color: var(--mango2); overflow: hidden; white-space: nowrap; padding: 10px 0; }
.cinta-pista { display: inline-flex; gap: 28px; animation: cinta 38s linear infinite; font-family: var(--serif-mi); font-size: 15px; letter-spacing: .3px; }
.cinta-pista span { display: inline-flex; gap: 28px; align-items: center; }
.cinta-pista i { color: var(--mango); font-style: normal; font-size: 11px; }
@keyframes cinta { to { transform: translateX(-50%); } }

.nav { z-index: 3 !important; display: flex; align-items: center; justify-content: space-between; padding-top: 22px; padding-bottom: 22px; position: relative; z-index: 2; }
.nav nav { display: flex; align-items: center; gap: 26px; }

.landing .nav-link { font-family: var(--sans-b); font-size: 15px; color: var(--marron); position: relative; padding: 4px 0; }
.nav-link::after { content: ''; position: absolute; left: 0; right: 0; bottom: -2px; height: 2px; background: var(--coral); transform: scaleX(0); transform-origin: left; transition: transform .25s ease; }
.nav-link:hover::after { transform: scaleX(1); }

.landing .btn { font-family: var(--sans-b) !important; font-size: 16px; border-radius: 999px; padding: 16px 26px; transition: transform .18s ease, box-shadow .18s ease, background .18s; }
.btn:hover { transform: translateY(-2px); }
.landing .btn-chico { padding: 11px 20px; font-size: 14px; }
.btn-oscuro { background: var(--marron) !important; color: #fff !important; box-shadow: 0 6px 0 -2px rgba(74,42,32,.25); }
.btn-mango { background: var(--mango) !important; color: var(--marron) !important; box-shadow: 0 8px 0 -3px #C98A00; }
.btn-linea { border: 2px solid rgba(255,240,219,.45) !important; color: var(--crema2) !important; }
.btn-linea:hover { border-color: var(--crema2) !important; }

.hero { display: grid; grid-template-columns: 1.05fr .95fr; gap: 40px; align-items: center; padding-top: 30px; padding-bottom: 90px; position: relative; }
.hero::before { content: ''; position: absolute; width: 620px; height: 620px; right: -160px; top: -120px; border-radius: 50%; background: radial-gradient(circle at 40% 40%, var(--mango2), rgba(255,227,168,0) 68%); z-index: 0; }
.hero::after { content: ''; position: absolute; width: 340px; height: 340px; left: -180px; bottom: -60px; border-radius: 50%; background: radial-gradient(circle, #FBD3CF, rgba(251,211,207,0) 70%); z-index: 0; }
.hero > * { position: relative; z-index: 1; }
.etiqueta { display: inline-flex; align-items: center; gap: 10px; font-family: var(--sans-b); font-size: 13px; letter-spacing: 1.5px; text-transform: uppercase; color: var(--marron2); background: #fff; border: 1px solid var(--arena); padding: 8px 14px; border-radius: 999px; }
.punto { width: 8px; height: 8px; border-radius: 50%; background: var(--verde); box-shadow: 0 0 0 4px rgba(33,112,58,.15); animation: latido 2s ease-in-out infinite; }
@keyframes latido { 50% { box-shadow: 0 0 0 8px rgba(33,112,58,0); } }
.hero h1 { font-family: var(--serif); font-weight: 900; font-size: clamp(50px, 7vw, 96px); line-height: .93; letter-spacing: -2.5px; margin-top: 22px; color: var(--marron); }
.hero h1 em { display: inline-block; transform: rotate(-3deg); }
.garabato { width: min(320px, 70%); height: 24px; margin: 6px 0 0 4px; }
.garabato path { fill: none; stroke: var(--mango); stroke-width: 6; stroke-linecap: round; stroke-dasharray: 400; stroke-dashoffset: 400; animation: trazo 1.4s .4s ease forwards; }
@keyframes trazo { to { stroke-dashoffset: 0; } }
.lead { font-size: 19px; line-height: 1.6; color: var(--marron2); max-width: 540px; margin-top: 18px !important; }
.tiendas { display: flex; flex-wrap: wrap; gap: 12px; margin-top: 30px; }
.tienda { display: inline-flex; align-items: center; gap: 10px; background: #141414; color: #fff; border-radius: 14px; padding: 10px 18px 10px 14px; font-family: var(--sans-b); font-size: 18px; line-height: 1.05; box-shadow: 0 10px 24px -10px rgba(20,20,20,.5); }
.tienda span { display: flex; flex-direction: column; }
.tienda small { font-family: var(--sans); font-size: 11px; opacity: .75; letter-spacing: .3px; }
.tiendas.claro .tienda { background: #fff; color: var(--marron); }
.chips { list-style: none; padding: 0; margin: 26px 0 0; display: flex; flex-wrap: wrap; gap: 10px; }
.chips li::before { content: ''; width: 7px; height: 7px; border-radius: 50%; background: var(--coral); }
.chips li { display: inline-flex; align-items: center; gap: 8px; font-family: var(--sans-b); font-size: 14px; background: rgba(255,255,255,.7); border: 1px dashed #D9C6B0; padding: 8px 14px; border-radius: 999px; }

.telefono-escena { position: relative; height: 620px; display: flex; align-items: center; justify-content: center; }
.telefono { width: 300px; height: 600px; border-radius: 48px; background: #1B1210; padding: 12px; box-shadow: 0 50px 80px -30px rgba(74,42,32,.55), inset 0 0 0 2px #3A2A25; transform: rotate(4deg); animation: flota 6s ease-in-out infinite; }
@keyframes flota { 50% { transform: rotate(4deg) translateY(-12px); } }
.isla { position: absolute; left: 50%; top: 22px; width: 92px; height: 26px; border-radius: 20px; background: #000; transform: translateX(-50%); z-index: 2; }
.telefono { position: relative; }
.pantalla { width: 100%; height: 100%; border-radius: 38px; background: var(--crema); overflow: hidden; padding: 50px 16px 16px; display: flex; flex-direction: column; gap: 12px; }
.app-top { display: flex; justify-content: space-between; align-items: center; }
.app-logo { font-family: 'Rubik_900Black', system-ui; font-size: 24px; color: var(--logo); }
.app-ubicacion { font-family: var(--sans-b); font-size: 11px; background: #fff; padding: 5px 9px; border-radius: 999px; }
.app-saludo small { display: block; font-size: 11px; color: var(--marron2); }
.app-saludo b { font-family: var(--serif); font-size: 22px; line-height: 1.1; letter-spacing: -.5px; }
.app-chips { display: flex; gap: 6px; }
.app-chips span { font-family: var(--sans-b); font-size: 11px; padding: 6px 10px; border-radius: 999px; background: #fff; border: 1px solid var(--arena); }
.app-chips .activo { background: var(--marron); color: #fff; border-color: var(--marron); }
.app-caja { display: flex; align-items: center; gap: 10px; background: #fff; border-radius: 18px; padding: 9px; box-shadow: 0 4px 14px -8px rgba(74,42,32,.3); }
.app-foto { width: 56px; height: 56px; border-radius: 14px; display: grid; place-items: center; font-size: 28px; flex-shrink: 0; }
.app-info { flex: 1; min-width: 0; display: flex; flex-direction: column; }
.app-info small { font-size: 10px; color: var(--marron2); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.app-info b { font-family: var(--sans-b); font-size: 13px; line-height: 1.2; }
.app-info span { font-size: 10px; color: var(--marron2); }
.app-precio { text-align: right; display: flex; flex-direction: column; }
.app-precio b { font-family: var(--serif); font-size: 18px; color: var(--coral); }
.app-precio s { font-size: 10px; color: var(--marron2); }
.sticker { position: absolute; z-index: 3; border-radius: 18px; padding: 12px 16px; display: flex; flex-direction: column; box-shadow: 0 16px 30px -14px rgba(74,42,32,.45); }
.sticker small { font-family: var(--sans-b); font-size: 11px; letter-spacing: .4px; }
.sticker-descuento { left: -2%; top: 46%; background: var(--coral); color: #fff; transform: rotate(-9deg); animation: bamboleo 5s ease-in-out infinite; }
.sticker-descuento b { font-family: var(--serif); font-size: 34px; line-height: 1; }
.sticker-codigo { right: 0; bottom: 14%; background: var(--mango); color: var(--marron); transform: rotate(7deg); animation: bamboleo 5s 1.2s ease-in-out infinite; }
.sticker-codigo b { font-family: var(--serif); font-size: 28px; letter-spacing: 4px; line-height: 1.1; }
@keyframes bamboleo { 50% { translate: 0 -8px; } }
.sello-giratorio { position: absolute; right: 4%; top: 2%; width: 132px; height: 132px; z-index: 3; display: grid; place-items: center; background: var(--marron); border-radius: 50%; box-shadow: 0 14px 30px -12px rgba(74,42,32,.6); }
.sello-giratorio svg { position: absolute; inset: 0; width: 100%; height: 100%; animation: gira 18s linear infinite; }
.sello-giratorio text { font-family: var(--sans-b); font-size: 9px; letter-spacing: 0; fill: var(--mango2); }
.sello-giratorio span { font-size: 40px; }
@keyframes gira { to { transform: rotate(360deg); } }

.kicker { display: inline-block; font-family: var(--sans-b); font-size: 13px; letter-spacing: 2px; text-transform: uppercase; color: var(--coral); margin-bottom: 14px; }
.kicker.claro { color: var(--mango); }
.landing h2 { font-family: var(--serif); font-size: clamp(38px, 5vw, 64px); line-height: 1; letter-spacing: -1.5px; }

.como { background: #fff; padding: 100px 0; border-top: 1px solid var(--arena); border-bottom: 1px solid var(--arena); }
.pasos { display: grid; grid-template-columns: repeat(3, 1fr); gap: 22px; margin-top: 48px; }
.paso { background: var(--crema); border-radius: 28px; padding: 30px; border: 1px solid var(--arena); transition: transform .25s ease, box-shadow .25s ease; }
.paso:hover { transform: translateY(-6px) rotate(-.6deg); box-shadow: 0 24px 40px -24px rgba(74,42,32,.35); }
.paso:nth-child(2) { background: var(--mango2); border-color: #F6D48A; }
.paso:nth-child(3) { background: var(--rosa); border-color: #F5CFCB; }
.paso-top { display: flex; justify-content: space-between; align-items: center; margin-bottom: 40px; }
.paso-n { font-family: var(--serif-i); font-size: 54px; line-height: 1; color: var(--marron); opacity: .9; }
.paso-emoji { font-size: 42px; width: 72px; height: 72px; display: grid; place-items: center; background: #fff; border-radius: 50%; }
.paso h3 { font-family: var(--serif-m); font-size: 26px; line-height: 1.15; letter-spacing: -.4px; margin-bottom: 10px; }
.paso p { color: var(--marron2); }

.manifiesto { background: var(--marron); color: var(--crema2); padding: 110px 0; text-align: center; overflow: hidden; }
.manifiesto p { font-family: var(--serif); font-size: clamp(40px, 6.4vw, 92px); line-height: 1; letter-spacing: -2px; max-width: 1000px; margin: 0 auto; }
.manifiesto em { color: var(--mango); }
.manifiesto-emojis { display: flex; justify-content: center; gap: 22px; margin-top: 44px; font-size: 44px; }
.manifiesto-emojis span { animation: salto 2.4s ease-in-out infinite; }
.manifiesto-emojis span:nth-child(2) { animation-delay: .2s; } .manifiesto-emojis span:nth-child(3) { animation-delay: .4s; }
.manifiesto-emojis span:nth-child(4) { animation-delay: .6s; } .manifiesto-emojis span:nth-child(5) { animation-delay: .8s; }
.manifiesto-emojis span:nth-child(6) { animation-delay: 1s; }
@keyframes salto { 50% { transform: translateY(-14px) rotate(-6deg); } }

.comercios { padding-top: 100px; padding-bottom: 40px; }
.comercios-card { display: grid; grid-template-columns: 1.3fr .7fr; gap: 40px; background: linear-gradient(135deg, #5A3328, var(--marron) 55%, #3A1F17); border-radius: 40px; padding: 56px; color: var(--crema2); position: relative; overflow: hidden; }
.comercios-card::before { content: '🥐'; position: absolute; font-size: 260px; right: -40px; bottom: -80px; opacity: .07; transform: rotate(-20deg); }
.comercios-card h2 { color: #fff; }
.comercios-card em { color: var(--mango); }
.beneficios { list-style: none; padding: 0; margin: 30px 0 34px; display: grid; gap: 14px; }
.beneficios li { position: relative; padding-left: 38px; font-size: 17px; }
.beneficios li::before { content: '✓'; position: absolute; left: 0; top: 0; width: 26px; height: 26px; border-radius: 50%; background: var(--mango); color: var(--marron); font-family: var(--sans-b); font-size: 14px; display: grid; place-items: center; }
.comercios-botones { display: flex; flex-wrap: wrap; gap: 14px; }
.plan { background: var(--crema); color: var(--marron); border-radius: 28px; padding: 30px; align-self: center; transform: rotate(2deg); box-shadow: 0 30px 50px -24px rgba(0,0,0,.5); position: relative; z-index: 1; }
.plan-titulo { font-family: var(--sans-b); font-size: 13px; letter-spacing: 2px; text-transform: uppercase; color: var(--coral); }
.plan-cifra { font-family: var(--serif); font-size: 72px; line-height: 1; letter-spacing: -2px; margin-top: 12px; }
.plan-cifra small { white-space: nowrap; font-family: var(--sans-b); font-size: 16px; letter-spacing: 0; margin-left: 6px; color: var(--marron2); }
.plan-alt { color: var(--marron2); margin-top: 6px !important; }
.plan-linea { margin-top: 18px; padding: 14px 16px; border-radius: 16px; background: var(--mango2); font-size: 15px; }
.plan-linea b { font-family: var(--serif); font-size: 22px; }
.plan-nota { font-size: 13px; color: var(--marron2); margin-top: 16px !important; line-height: 1.5; }

.preguntas { padding-top: 90px; padding-bottom: 40px; max-width: 900px; }
.lista-preguntas { margin-top: 36px; display: grid; gap: 12px; }
.lista-preguntas details { background: #fff; border: 1px solid var(--arena); border-radius: 20px; padding: 20px 24px; transition: background .2s; }
.lista-preguntas details[open] { background: var(--crema2); }
.lista-preguntas summary { font-family: var(--serif-m); font-size: 21px; cursor: pointer; list-style: none; display: flex; justify-content: space-between; align-items: center; gap: 16px; }
.lista-preguntas summary::-webkit-details-marker { display: none; }
.lista-preguntas summary::after { content: '+'; font-family: var(--sans-b); font-size: 24px; color: var(--coral); transition: transform .2s; }
.lista-preguntas details[open] summary::after { transform: rotate(45deg); }
.lista-preguntas details p { margin-top: 12px; color: var(--marron2); }

.final { padding-top: 60px; padding-bottom: 60px; }
.final-card { background: var(--coral); color: #fff; border-radius: 40px; padding: 70px 40px; text-align: center; position: relative; overflow: hidden; }
.final-card::before, .final-card::after { content: ''; position: absolute; border-radius: 50%; background: rgba(255,255,255,.08); }
.final-card::before { width: 380px; height: 380px; left: -120px; top: -160px; }
.final-card::after { width: 260px; height: 260px; right: -80px; bottom: -120px; }
.final-card h2 { color: #fff; position: relative; }
.final-card em { color: var(--mango2); }
.final-card p { max-width: 520px; margin: 16px auto 0; font-size: 18px; opacity: .92; position: relative; }
.final-card .tiendas { justify-content: center; position: relative; }

.pie { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 18px; padding-top: 30px; padding-bottom: 40px; border-top: 1px solid var(--arena); }
.pie .logo { font-size: 28px; }
.pie-links { display: flex; flex-wrap: wrap; gap: 22px; }
.pie-links a, .pie-links button { font-family: var(--sans-b); font-size: 14px; color: var(--marron); text-decoration: none; }
.pie-links a:hover, .pie-links button:hover { color: var(--coral); }
.pie small { width: 100%; color: var(--marron2); font-size: 13px; }

@media (max-width: 960px) {
  .hero { grid-template-columns: 1fr; padding-bottom: 60px; }
  .telefono-escena { height: 600px; }
  .pasos { grid-template-columns: 1fr; }
  .comercios-card { grid-template-columns: 1fr; padding: 36px 26px; }
  .plan { transform: none; }
  .nav .nav-link { display: none; }
}
@media (max-width: 560px) {
  .contenedor { padding-left: 20px; padding-right: 20px; }
  .nav { padding-top: 16px; padding-bottom: 12px; }
  .landing .btn-chico { padding: 9px 15px; font-size: 13px; }
  .plan-cifra { font-size: 56px; }
  .manifiesto-emojis { gap: 10px; font-size: 32px; }
  .chips li { font-size: 13px; padding: 7px 12px; }
  .comercios { padding-top: 64px; }
  .preguntas { padding-top: 64px; }
  .final { padding-top: 40px; padding-bottom: 40px; }
  .hero { padding-top: 18px; }
  .hero h1 { letter-spacing: -1.5px; }
  .telefono-escena { transform: scale(.86); height: 540px; margin: -20px 0; }
  .sticker-descuento { left: -4%; } .sticker-codigo { right: -4%; } .sello-giratorio { right: -2%; }
  .como, .manifiesto { padding: 70px 0; }
  .final-card { padding: 50px 22px; border-radius: 30px; }
  .comercios-card { border-radius: 30px; }
}
@media (prefers-reduced-motion: reduce) {
  .landing *, .landing *::before, .landing *::after { animation: none !important; transition: none !important; }
  .garabato path { stroke-dashoffset: 0; }
}
`;
