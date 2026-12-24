import React from 'react';
import { Animated } from 'react-native';
import { Circle, CircleProps } from 'react-native-svg';

/**
 * react-native-web's Animated injects `collapsable: false` into every animated
 * component. SVG elements forward unknown props to the DOM, which makes React
 * warn about a non-boolean attribute, so the prop is filtered out before it
 * reaches <Circle />.
 */
const CircleBase = React.forwardRef<
  Circle,
  CircleProps & { collapsable?: boolean }
>(function CircleBase({ collapsable: _collapsable, ...rest }, ref) {
  return <Circle ref={ref} {...rest} />;
});

export const AnimatedSvgCircle = Animated.createAnimatedComponent(CircleBase);
