import { useEffect } from "react";
import Animated, { useAnimatedProps, useSharedValue, withDelay, withTiming } from "react-native-reanimated";
import Svg, { Path } from "react-native-svg";

import { useReduceMotion } from "@/lib/motion";

import { easing } from "./CalmIn";

const AnimatedPath = Animated.createAnimatedComponent(Path);
const LENGTH = 24;

/** A check mark that draws itself once. */
export function CheckDraw({ size = 20, color, delay = 0, length = 300, play = true }: { size?: number; color: string; delay?: number; length?: number; play?: boolean }) {
  const reduced = useReduceMotion();
  const still = !play || reduced;
  const drawn = useSharedValue(still ? 1 : 0);
  useEffect(() => {
    if (still) return;
    drawn.value = withDelay(delay, withTiming(1, { duration: length, easing: easing.out }));
    // Once, on mount.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  const props = useAnimatedProps(() => ({ strokeDashoffset: LENGTH * (1 - drawn.value) }));
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" accessible={false}>
      <AnimatedPath
        d="M5 12.5l4.5 4.5L19 7.5"
        stroke={color}
        strokeWidth={3}
        strokeLinecap="round"
        strokeLinejoin="round"
        fill="none"
        strokeDasharray={LENGTH}
        animatedProps={props}
      />
    </Svg>
  );
}
