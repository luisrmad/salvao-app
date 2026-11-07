import { View } from 'react-native';
import Svg, { Circle, Ellipse, Path, Rect } from 'react-native-svg';

import { colors } from '@/theme';

export function Chiguire({ size = 80, background = colors.mangoClaro }: { size?: number; background?: string }) {
  return (
    <View
      style={{
        width: size,
        height: size,
        borderRadius: size / 2,
        backgroundColor: background,
        overflow: 'hidden',
      }}>
      <Svg width={size} height={size} viewBox="20 40 160 160">
        <Ellipse cx={100} cy={204} rx={53} ry={34} fill="#875B3E" />
        <Circle cx={64} cy={87} r={11} fill="#785034" />
        <Circle cx={136} cy={87} r={11} fill="#785034" />
        <Rect x={49} y={80} width={102} height={96} rx={48} fill="#9D7250" />
        <Rect x={71} y={125} width={58} height={41} rx={20} fill="#875B3E" />
        <Circle cx={100} cy={75} r={16} fill="#FF9A1F" />
        <Path d="M100 60 C106 53 113 53 114 55 C110 62 105 63 100 60 Z" fill="#2E9651" />
        <Path
          d="M76 111 Q82 104 88 111 M112 111 Q118 104 124 111 M92 152 Q100 158 108 152"
          stroke="#2B1B12"
          strokeWidth={4}
          strokeLinecap="round"
          fill="none"
        />
        <Ellipse cx={89} cy={137} rx={4.4} ry={3.2} fill="#2B1B12" />
        <Ellipse cx={111} cy={137} rx={4.4} ry={3.2} fill="#2B1B12" />
      </Svg>
    </View>
  );
}
