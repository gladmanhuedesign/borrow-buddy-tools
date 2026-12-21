import { useEffect, useState } from "react";
import { View } from "react-native";
import Animated, { cancelAnimation, useAnimatedStyle, useSharedValue, withRepeat, withTiming } from "react-native-reanimated";

import { useReduceMotion } from "@/lib/motion";
import { SCAN_SWEEP_MS } from "@/lib/motion-timings";
import { useThemeColors } from "@/lib/theme";

import { easing } from "./CalmIn";

const corners = [
  { top: 12, left: 12, borderTopWidth: 3, borderLeftWidth: 3, borderTopLeftRadius: 10 },
  { top: 12, right: 12, borderTopWidth: 3, borderRightWidth: 3, borderTopRightRadius: 10 },
  { bottom: 12, left: 12, borderBottomWidth: 3, borderLeftWidth: 3, borderBottomLeftRadius: 10 },
  { bottom: 12, right: 12, borderBottomWidth: 3, borderRightWidth: 3, borderBottomRightRadius: 10 },
] as const;

/**
 * Shown over a photo while it is being checked: a green line sweeping down and back, and corner
 * brackets breathing. `compact` is the small version for a thumbnail: the line only. Never takes taps.
 */
export function ScanOverlay({ compact = false }: { compact?: boolean }) {
  const colors = useThemeColors();
  const reduced = useReduceMotion();
  const [height, setHeight] = useState(0);
  const sweep = useSharedValue(0);
  useEffect(() => {
    if (reduced) return;
    sweep.value = withRepeat(withTiming(1, { duration: SCAN_SWEEP_MS, easing: easing.inOut }), -1, true);
    return () => cancelAnimation(sweep);
  }, [reduced, sweep]);
  const line = useAnimatedStyle(() => ({ transform: [{ translateY: sweep.value * Math.max(0, height - 3) }] }));
  const breathe = useAnimatedStyle(() => ({ opacity: 0.55 + 0.45 * Math.abs(1 - 2 * sweep.value) }));
  return (
    <View
      testID="scan-overlay"
      pointerEvents="none"
      accessible={false}
      style={{ position: "absolute", top: 0, left: 0, right: 0, bottom: 0 }}
      onLayout={(event) => setHeight(event.nativeEvent.layout.height)}
    >
      {reduced ? null : (
        <Animated.View
          style={[{ position: "absolute", left: 0, right: 0, top: 0, height: compact ? 2 : 3, backgroundColor: colors.brand, opacity: 0.9 }, line]}
        />
      )}
      {compact
        ? null
        : corners.map((corner, index) => (
            <Animated.View
              key={index}
              style={[{ position: "absolute", width: 26, height: 26, borderColor: colors.brandForeground }, corner, reduced ? null : breathe]}
            />
          ))}
    </View>
  );
}
