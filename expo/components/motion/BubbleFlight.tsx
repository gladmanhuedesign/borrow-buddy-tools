import { useEffect } from "react";
import Animated, { ReduceMotion, useAnimatedStyle, useSharedValue, withDelay, withSequence, withTiming } from "react-native-reanimated";

import { useReduceMotion } from "@/lib/motion";
import { PARTS, REDUCED_FADE_MS } from "@/lib/motion-timings";
import { useThemeColors } from "@/lib/theme";

import { easing } from "./CalmIn";

const SIZE = 28;
const parts = PARTS.requestSent;
type Point = { x: number; y: number };

/**
 * "Request sent": a small green bubble leaves the button and lands on the owner's avatar.
 * Drawn over the page and never takes taps; `from` and `to` are centres inside the same parent.
 */
export function BubbleFlight({ from, to, onLanded }: { from: Point; to: Point; onLanded?: () => void }) {
  const colors = useThemeColors();
  const reduced = useReduceMotion();
  const flight = useSharedValue(reduced ? 1 : 0);
  const opacity = useSharedValue(0);
  useEffect(() => {
    const landing = reduced ? REDUCED_FADE_MS : parts.flight[0] + parts.flight[1];
    if (reduced) {
      // A plain fade at the avatar, which Reduce Motion would otherwise skip as well.
      const fade = { duration: REDUCED_FADE_MS, reduceMotion: ReduceMotion.Never };
      opacity.value = withSequence(withTiming(1, fade), withTiming(0, fade));
    } else {
      opacity.value = withSequence(
        withDelay(parts.flight[0], withTiming(1, { duration: 100 })),
        withDelay(parts.flight[1] - 100, withTiming(0, { duration: parts.pulse[1] })),
      );
      flight.value = withDelay(parts.flight[0], withTiming(1, { duration: parts.flight[1], easing: easing.inOut }));
    }
    const timer = setTimeout(() => onLanded?.(), landing);
    return () => clearTimeout(timer);
    // Once, on mount.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  const style = useAnimatedStyle(() => {
    const p = flight.value;
    // A shallow arc, so it reads as carried rather than slid.
    const lift = Math.sin(p * Math.PI) * 24;
    return {
      opacity: opacity.value,
      transform: [
        { translateX: from.x + (to.x - from.x) * p - SIZE / 2 },
        { translateY: from.y + (to.y - from.y) * p - SIZE / 2 - lift },
        { scale: 1 - 0.25 * p },
      ],
    };
  });
  return (
    <Animated.View
      testID="request-bubble"
      pointerEvents="none"
      accessible={false}
      style={[
        { position: "absolute", left: 0, top: 0, width: SIZE, height: SIZE, borderRadius: 10, borderBottomLeftRadius: 3, backgroundColor: colors.brand },
        style,
      ]}
    />
  );
}

/** A short pulse for the avatar the bubble lands on. `beat` changes each time it should play. */
export function usePulse(beat: number) {
  const reduced = useReduceMotion();
  const scale = useSharedValue(1);
  useEffect(() => {
    if (beat === 0 || reduced) return;
    const half = parts.pulse[1] / 2;
    scale.value = withSequence(withTiming(1.18, { duration: half, easing: easing.out }), withTiming(1, { duration: half, easing: easing.inOut }));
  }, [beat, reduced, scale]);
  return useAnimatedStyle(() => ({ transform: [{ scale: scale.value }] }));
}
