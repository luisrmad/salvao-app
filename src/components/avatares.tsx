import { View } from 'react-native';
import Svg, { Circle, Ellipse, G, Path, Rect } from 'react-native-svg';

import { colors } from '@/theme';

// C26 · Avatares del perfil: 9 animales venezolanos con nombre (Documento maestro).
// El id se guarda en perfiles.avatar (texto ^[a-z_]{2,30}$); el color de fondo en perfiles.avatar_color.
export const AVATARES = [
  { id: 'chiguire', nombre: 'Chigüire Echao' },
  { id: 'guacamaya', nombre: 'Guacamaya Bochinchera' },
  { id: 'turpial', nombre: 'Turpial Criollo' },
  { id: 'cunaguaro', nombre: 'Cunaguaro Fino' },
  { id: 'oso', nombre: 'Oso del Páramo' },
  { id: 'tonina', nombre: 'Tonina del Orinoco' },
  { id: 'morrocoy', nombre: 'Morrocoy Sin Apuro' },
  { id: 'araguato', nombre: 'Araguato Gritón' },
  { id: 'cachicamo', nombre: 'Cachicamo Chambeador' },
] as const;

export type AvatarId = (typeof AVATARES)[number]['id'];

export function nombreAvatar(id: string | null | undefined): string {
  return AVATARES.find((a) => a.id === id)?.nombre ?? AVATARES[0].nombre;
}

const OJO = '#2B1B12';

// Ojitos felices (arquitos) y sonrisa, iguales en todos para que se vean de la misma familia.
function Cara({ y = 111, sep = 24, boca = 152, color = OJO }: { y?: number; sep?: number; boca?: number; color?: string }) {
  const l = 100 - sep;
  const r = 100 + sep;
  return (
    <Path
      d={`M${l - 6} ${y} Q${l} ${y - 7} ${l + 6} ${y} M${r - 6} ${y} Q${r} ${y - 7} ${r + 6} ${y} M92 ${boca} Q100 ${boca + 6} 108 ${boca}`}
      stroke={color}
      strokeWidth={4}
      strokeLinecap="round"
      fill="none"
    />
  );
}

function Chiguire() {
  return (
    <G>
      <Ellipse cx={100} cy={204} rx={53} ry={34} fill="#875B3E" />
      <Circle cx={64} cy={87} r={11} fill="#785034" />
      <Circle cx={136} cy={87} r={11} fill="#785034" />
      <Rect x={49} y={80} width={102} height={96} rx={48} fill="#9D7250" />
      <Rect x={71} y={125} width={58} height={41} rx={20} fill="#875B3E" />
      <Circle cx={100} cy={75} r={16} fill="#FF9A1F" />
      <Path d="M100 60 C106 53 113 53 114 55 C110 62 105 63 100 60 Z" fill="#2E9651" />
      <Cara />
      <Ellipse cx={89} cy={137} rx={4.4} ry={3.2} fill={OJO} />
      <Ellipse cx={111} cy={137} rx={4.4} ry={3.2} fill={OJO} />
    </G>
  );
}

function Guacamaya() {
  return (
    <G>
      <Ellipse cx={100} cy={206} rx={50} ry={34} fill="#2F7DD1" />
      <Path d="M100 52 C92 40 96 32 104 30 C104 40 110 44 100 52 Z" fill="#FFB400" />
      <Path d="M108 56 C108 42 116 38 122 40 C118 48 120 54 108 56 Z" fill="#2E9651" />
      <Rect x={52} y={56} width={96} height={118} rx={48} fill="#E0322C" />
      <Ellipse cx={76} cy={112} rx={17} ry={20} fill="#FFFFFF" />
      <Ellipse cx={124} cy={112} rx={17} ry={20} fill="#FFFFFF" />
      <Path d="M68 104 L82 106 M68 114 L80 115 M132 104 L118 106 M132 114 L120 115" stroke="#C9C1B8" strokeWidth={2} strokeLinecap="round" />
      <Cara y={110} sep={22} boca={500} />
      <Path d="M86 128 C86 116 114 116 114 128 C114 146 104 160 100 162 C96 160 86 146 86 128 Z" fill="#F3EADD" />
      <Path d="M90 140 C94 152 100 158 100 162 C96 160 90 150 90 140 Z" fill="#2B1B12" />
    </G>
  );
}

function Turpial() {
  return (
    <G>
      <Ellipse cx={100} cy={206} rx={52} ry={34} fill="#FF9A1F" />
      <Path d="M56 160 C40 170 36 188 42 200 C58 190 66 176 70 164 Z" fill="#2B1B12" />
      <Path d="M144 160 C160 170 164 188 158 200 C142 190 134 176 130 164 Z" fill="#2B1B12" />
      <Rect x={60} y={170} width={20} height={8} rx={4} fill="#FFFFFF" />
      <Rect x={120} y={170} width={20} height={8} rx={4} fill="#FFFFFF" />
      <Rect x={54} y={64} width={92} height={110} rx={46} fill="#FF9A1F" />
      {/* Capucha y babero negros del turpial */}
      <Path d="M54 112 C54 84 74 64 100 64 C126 64 146 84 146 112 L146 122 C134 124 120 128 112 140 L100 166 L88 140 C80 128 66 124 54 122 Z" fill="#2B1B12" />
      {/* Piel azul alrededor del ojo */}
      <Ellipse cx={78} cy={108} rx={12} ry={10} fill="#3C7FD8" />
      <Ellipse cx={122} cy={108} rx={12} ry={10} fill="#3C7FD8" />
      <Path d="M71 110 Q78 103 85 110 M115 110 Q122 103 129 110" stroke="#FFFFFF" strokeWidth={4} strokeLinecap="round" fill="none" />
      <Path d="M90 122 L110 122 L100 142 Z" fill="#B9BEC4" />
    </G>
  );
}

function Cunaguaro() {
  const manchas = [
    [66, 98],
    [134, 98],
    [60, 132],
    [140, 132],
    [100, 86],
  ];
  return (
    <G>
      <Ellipse cx={100} cy={206} rx={52} ry={34} fill="#D99A4E" />
      <Path d="M54 98 L60 54 L90 80 Z" fill="#C9873A" />
      <Path d="M146 98 L140 54 L110 80 Z" fill="#C9873A" />
      <Path d="M62 88 L64 66 L80 80 Z" fill="#F3D2B0" />
      <Path d="M138 88 L136 66 L120 80 Z" fill="#F3D2B0" />
      <Rect x={48} y={70} width={104} height={104} rx={50} fill="#E8A95A" />
      {manchas.map(([x, y]) => (
        <G key={`${x}-${y}`}>
          <Circle cx={x} cy={y} r={7} fill="none" stroke="#5A3A22" strokeWidth={3} />
          <Circle cx={x} cy={y} r={2.4} fill="#5A3A22" />
        </G>
      ))}
      <Ellipse cx={100} cy={146} rx={26} ry={20} fill="#FFF3E2" />
      <Cara y={116} sep={22} boca={152} />
      <Path d="M94 136 L106 136 L100 143 Z" fill="#C2504A" />
      <Path d="M72 146 L56 142 M72 152 L56 154 M128 146 L144 142 M128 152 L144 154" stroke="#5A3A22" strokeWidth={2} strokeLinecap="round" />
    </G>
  );
}

function Oso() {
  return (
    <G>
      <Ellipse cx={100} cy={206} rx={54} ry={34} fill="#3A2A22" />
      <Circle cx={60} cy={80} r={15} fill="#2B1F19" />
      <Circle cx={140} cy={80} r={15} fill="#2B1F19" />
      <Rect x={48} y={72} width={104} height={104} rx={50} fill="#3A2A22" />
      {/* "Anteojos" claros del oso frontino */}
      <Path d="M62 118 C62 96 84 92 92 108 C96 116 92 132 80 134 C70 136 62 128 62 118 Z" fill="#F0DFC4" />
      <Path d="M138 118 C138 96 116 92 108 108 C104 116 108 132 120 134 C130 136 138 128 138 118 Z" fill="#F0DFC4" />
      <Ellipse cx={100} cy={148} rx={24} ry={18} fill="#F0DFC4" />
      <Cara y={116} sep={22} boca={156} />
      <Ellipse cx={100} cy={141} rx={7} ry={5} fill={OJO} />
    </G>
  );
}

function Tonina() {
  return (
    <G>
      <Ellipse cx={100} cy={208} rx={50} ry={32} fill="#E58FA3" />
      <Path d="M86 70 C92 50 108 46 116 52 C106 56 102 64 100 72 Z" fill="#D9778E" />
      <Rect x={50} y={68} width={100} height={102} rx={50} fill="#F2A7B8" />
      <Path d="M80 134 C80 124 120 124 120 134 L114 162 C110 170 90 170 86 162 Z" fill="#F9CBD5" />
      <Cara y={112} sep={22} boca={154} />
      <Circle cx={68} cy={128} r={6} fill="#EC8FA4" />
      <Circle cx={132} cy={128} r={6} fill="#EC8FA4" />
      <Circle cx={100} cy={82} r={4} fill="#D9778E" />
    </G>
  );
}

function Morrocoy() {
  return (
    <G>
      <Path d="M36 196 C36 150 64 130 100 130 C136 130 164 150 164 196 Z" fill="#6B4A2B" />
      <Path d="M70 150 L100 140 L130 150 L124 176 L76 176 Z" fill="#8A6236" stroke="#4E3420" strokeWidth={3} />
      <Path d="M40 182 L70 176 M160 182 L130 176" stroke="#4E3420" strokeWidth={3} />
      <Circle cx={60} cy={162} r={6} fill="#E8A21D" />
      <Circle cx={140} cy={162} r={6} fill="#E8A21D" />
      <Rect x={58} y={58} width={84} height={88} rx={42} fill="#8FA36B" />
      <Circle cx={74} cy={84} r={5} fill="#E8A21D" />
      <Circle cx={128} cy={78} r={4} fill="#E8A21D" />
      <Path d="M76 104 L88 104 M112 104 L124 104" stroke={OJO} strokeWidth={4} strokeLinecap="round" />
      <Path d="M90 124 Q100 130 110 124" stroke={OJO} strokeWidth={4} strokeLinecap="round" fill="none" />
    </G>
  );
}

function Araguato() {
  return (
    <G>
      <Ellipse cx={100} cy={206} rx={54} ry={34} fill="#A63A1E" />
      <Circle cx={54} cy={110} r={14} fill="#B4462A" />
      <Circle cx={146} cy={110} r={14} fill="#B4462A" />
      <Rect x={48} y={64} width={104} height={110} rx={50} fill="#C2532F" />
      <Path d="M66 94 C66 80 82 76 100 84 C118 76 134 80 134 94 C134 104 124 108 116 106 L84 106 C76 108 66 104 66 94 Z" fill="#3E2318" />
      <Ellipse cx={100} cy={138} rx={32} ry={30} fill="#3E2318" />
      <Path d="M80 96 Q86 90 92 96 M108 96 Q114 90 120 96" stroke="#F3EADD" strokeWidth={4} strokeLinecap="round" fill="none" />
      {/* Boca abierta: el grito */}
      <Ellipse cx={100} cy={146} rx={11} ry={13} fill="#2B1B12" />
      <Ellipse cx={100} cy={152} rx={6} ry={5} fill="#E06B6B" />
      <Circle cx={93} cy={126} r={2.6} fill="#F3EADD" />
      <Circle cx={107} cy={126} r={2.6} fill="#F3EADD" />
    </G>
  );
}

function Cachicamo() {
  return (
    <G>
      <Path d="M30 200 C30 150 62 120 100 120 C138 120 170 150 170 200 Z" fill="#8C7A6B" />
      <Path d="M46 172 C70 160 130 160 154 172 M40 188 C70 176 130 176 160 188 M56 154 C76 146 124 146 144 154" stroke="#6E5D50" strokeWidth={4} fill="none" />
      <Path d="M76 66 L70 40 L90 58 Z" fill="#B8A595" />
      <Path d="M124 66 L130 40 L110 58 Z" fill="#B8A595" />
      <Rect x={64} y={54} width={72} height={86} rx={36} fill="#C9B6A5" />
      <Ellipse cx={100} cy={128} rx={18} ry={14} fill="#DCCBBB" />
      <Cara y={98} sep={16} boca={500} />
      <Ellipse cx={100} cy={124} rx={6} ry={4.5} fill={OJO} />
      <Path d="M94 134 Q100 139 106 134" stroke={OJO} strokeWidth={3.5} strokeLinecap="round" fill="none" />
      {/* Casco de chamba */}
      <Path d="M62 70 C62 44 138 44 138 70 Z" fill="#FFB400" />
      <Rect x={56} y={66} width={88} height={9} rx={4.5} fill="#E69A00" />
      <Rect x={96} y={46} width={8} height={22} rx={4} fill="#E69A00" />
    </G>
  );
}

const DIBUJOS: Record<AvatarId, () => React.JSX.Element> = {
  chiguire: Chiguire,
  guacamaya: Guacamaya,
  turpial: Turpial,
  cunaguaro: Cunaguaro,
  oso: Oso,
  tonina: Tonina,
  morrocoy: Morrocoy,
  araguato: Araguato,
  cachicamo: Cachicamo,
};

export function Avatar({
  id,
  size = 80,
  background = colors.mangoClaro,
}: {
  id?: string | null;
  size?: number;
  background?: string;
}) {
  const Dibujo = DIBUJOS[(id ?? 'chiguire') as AvatarId] ?? Chiguire;
  return (
    <View style={{ width: size, height: size, borderRadius: size / 2, backgroundColor: background, overflow: 'hidden' }}>
      <Svg width={size} height={size} viewBox="20 40 160 160">
        <Dibujo />
      </Svg>
    </View>
  );
}
