import { cssInterop } from "nativewind";
import { type ReactNode, useEffect } from "react";
import type { StyleProp, ViewStyle } from "react-native";
import Animated, { Easing, ReduceMotion, useAnimatedStyle, useSharedValue, withDelay, withTiming } from "react-native-reanimated";

import { useReduceMotion } from "@/lib/motion";
import { EASE, REDUCED_FADE_MS } from "@/lib/motion-timings";

// NativeWind styles react-native's own views; the animated view has to be registered to take className too.
cssInterop(Animated.View, { className: "style" });

export const easing = {
  inOut: Easing.bezier(...EASE.inOut),
  out: Easing.bezier(...EASE.out),
  overshoot: Easing.bezier(...EASE.overshoot),
};

type CalmInProps = {
  children?: ReactNode;
  /** rise: up a few points. pop: grows with a small overshoot. shrink: lands from larger. fade: opacity only. */
  kind?: "rise" | "pop" | "shrink" | "fade";
  delay?: number;
  length?: number;
  /** False shows the content at rest, with no animation. */
  play?: boolean;
  style?: StyleProp<ViewStyle>;
  className?: string;
  testID?: string;
};

/** Brings its content in once, on mount. It never takes taps away: the content is in place from the start. */
export function CalmIn({ children, kind = "rise", delay = 0, length = 300, play = true, style, className, testID }: CalmInProps) {
  const reduced = useReduceMotion();
  const progress = useSharedValue(play ? 0 : 1);
  useEffect(() => {
    if (!play) return;
    progress.value = reduced
      ? // Reduce Motion would otherwise skip this too: the short fade is what replaces the movement.
        withTiming(1, { duration: REDUCED_FADE_MS, reduceMotion: ReduceMotion.Never })
      : withDelay(delay, withTiming(1, { duration: length, easing: kind === "pop" ? easing.overshoot : kind === "shrink" ? easing.inOut : easing.out }));
    // Once, on mount.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  const animated = useAnimatedStyle(() => {
    const p = progress.value;
    // The overshoot runs past 1, so opacity is capped.
    const opacity = Math.min(1, Math.max(0, kind === "shrink" ? p * 3 : p));
    if (reduced || kind === "fade") return { opacity };
    if (kind === "rise") return { opacity, transform: [{ translateY: (1 - p) * 10 }] };
    if (kind === "pop") return { opacity, transform: [{ scale: 0.4 + 0.6 * p }] };
    return { opacity, transform: [{ scale: 1.8 - 0.8 * p }] };
  });
  return (
    <Animated.View style={[style, animated]} className={className} testID={testID}>
      {children}
    </Animated.View>
  );
}
