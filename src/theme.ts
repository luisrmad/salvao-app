export const colors = {
  crema: '#FFF8EC',
  cremaOscura: '#FFF0DB',
  arena: '#F3EADD',
  borde: '#EDE3D6',
  blanco: '#FFFFFF',
  coral: '#C93A46',
  coralLogo: '#9C2C28',
  rojoPrecio: '#AE2A38',
  rosa: '#FCE6E4',
  mango: '#FFB400',
  mangoClaro: '#FFE3A8',
  marron: '#4A2A20',
  marronSuave: '#7A5C50',
  verde: '#21703A',
  verdeOk: '#2E9651',
  verdeClaro: '#E3F0E6',
  negro: '#141414',
};

// Tipografía de la app, alineada con la web informativa: títulos en Fraunces (con serifa),
// botones y etiquetas en Plus Jakarta Sans gruesa. Rubik queda solo para el logo "salvao".
export const fonts = {
  black: 'Fraunces_900Black',
  blackItalic: 'Fraunces_900Black_Italic',
  serif: 'Fraunces_800ExtraBold',
  bold: 'PlusJakartaSans_800ExtraBold',
  logo: 'Rubik_900Black',
  body: 'PlusJakartaSans_400Regular',
  bodyMedium: 'PlusJakartaSans_500Medium',
  bodyBold: 'PlusJakartaSans_700Bold',
};

// Tipografía de los paneles (comercio, admin, registro de locales): una sola familia, más sobria y legible
// que Rubik para tablas, cifras y formularios. El logo "salvao" sigue en Rubik.
export const fontsPanel = {
  titulo: 'PlusJakartaSans_800ExtraBold',
  bold: 'PlusJakartaSans_700Bold',
  semi: 'PlusJakartaSans_600SemiBold',
};

export const radius = { card: 22, button: 999, pill: 999 };

// Sombra suave de las tarjetas (igual que en la web).
export const sombra = {
  shadowColor: '#4A2A20',
  shadowOpacity: 0.08,
  shadowRadius: 16,
  shadowOffset: { width: 0, height: 6 },
  elevation: 3,
} as const;

export const screenPadding = 20;
