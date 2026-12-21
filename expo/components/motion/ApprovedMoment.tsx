import { Image, type ImageProps } from "expo-image";
import { useEffect, useState } from "react";
import { View } from "react-native";
import Animated, { useAnimatedStyle, useSharedValue, withDelay, withTiming } from "react-native-reanimated";

import { Avatar } from "@/components/paper/Avatar";
import { Button } from "@/components/ui/Button";
import { Text } from "@/components/ui/Text";
import { success } from "@/lib/haptics";
import { useReduceMotion } from "@/lib/motion";
import { PARTS } from "@/lib/motion-timings";
import { firstName, pickupDay } from "@/lib/request-dates";
import { useThemeColors } from "@/lib/theme";

import { CalmIn, easing } from "./CalmIn";
import { CheckDraw } from "./CheckDraw";

const AVATAR = 44;
const TOOL = 36;
const parts = PARTS.requestApproved;

type ApprovedMomentProps = {
  ownerName: string;
  toolName: string;
  photo: ImageProps["source"] | null;
  /** The request's first day, "YYYY-MM-DD". */
  startDate: string;
  /** True the first time the borrower sees the approval; afterwards the card shows at rest. */
  play: boolean;
  onCalendar: () => void;
  onMessage: () => void;
};

/**
 * "Sam said yes": the tool slides from the owner to you along a dotted track, a ring bursts, a check
 * draws itself and the words come in. 1.2s in all; the buttons work from the first frame.
 */
export function ApprovedMoment({ ownerName, toolName, photo, startDate, play, onCalendar, onMessage }: ApprovedMomentProps) {
  const colors = useThemeColors();
  const reduced = useReduceMotion();
  const moving = play && !reduced;
  const owner = firstName(ownerName);
  const [width, setWidth] = useState(0);
  const slide = useSharedValue(moving ? 0 : 1);
  const burst = useSharedValue(0);
  useEffect(() => {
    if (!play) return;
    success();
    if (reduced) return;
    slide.value = withDelay(parts.slide[0], withTiming(1, { duration: parts.slide[1], easing: easing.out }));
    burst.value = withDelay(parts.burst[0], withTiming(1, { duration: parts.burst[1], easing: easing.out }));
    // Once, on mount.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  const distance = Math.max(0, width - AVATAR * 2 - TOOL - 16);
  const toolStyle = useAnimatedStyle(() => ({ transform: [{ translateX: slide.value * distance }] }));
  const ringStyle = useAnimatedStyle(() => ({
    opacity: burst.value === 0 ? 0 : 0.7 * (1 - burst.value),
    transform: [{ scale: 1 + 0.8 * burst.value }],
  }));

  return (
    <CalmIn kind="fade" play={play && reduced} testID="approved-moment" className="gap-item rounded-card bg-brand-soft p-inset">
      <View
        className="flex-row items-center"
        style={{ height: AVATAR }}
        onLayout={(event) => setWidth(event.nativeEvent.layout.width)}
        accessible
        accessibilityLabel={`${toolName} goes from ${owner} to you`}
      >
        <Avatar name={ownerName} size={AVATAR} />
        <View className="flex-1 justify-center px-stack">
          <View style={{ borderTopWidth: 2, borderStyle: "dotted", borderColor: colors.brand, opacity: 0.6 }} />
        </View>
        <View style={{ width: AVATAR, height: AVATAR }}>
          <Animated.View
            pointerEvents="none"
            style={[{ position: "absolute", width: AVATAR, height: AVATAR, borderRadius: AVATAR / 2, borderWidth: 3, borderColor: colors.brand }, ringStyle]}
          />
          <Avatar name="Me" size={AVATAR} />
          <View
            className="absolute -bottom-[4px] -right-[4px] h-[22px] w-[22px] items-center justify-center rounded-full"
            style={{ backgroundColor: colors.brand }}
          >
            <CheckDraw size={14} color={colors.brandForeground} delay={parts.check[0]} length={parts.check[1]} play={play} />
          </View>
        </View>
        <Animated.View
          pointerEvents="none"
          style={[
            { position: "absolute", left: AVATAR + 8, top: (AVATAR - TOOL) / 2, width: TOOL, height: TOOL, borderRadius: 10, overflow: "hidden", backgroundColor: colors.card },
            toolStyle,
          ]}
        >
          {photo ? <Image source={photo} contentFit="cover" style={{ width: TOOL, height: TOOL }} accessible={false} /> : null}
        </Animated.View>
      </View>
      <CalmIn kind="rise" play={moving} delay={parts.words[0]} length={parts.words[1]}>
        <Text className="font-jk-bold text-[17px] leading-[23px]">
          {owner} said yes · pick up {pickupDay(startDate)}
        </Text>
      </CalmIn>
      <View className="flex-row gap-stack">
        <Button variant="tinted" className="flex-1 bg-card px-2" onPress={onCalendar}>
          Add to calendar
        </Button>
        <Button className="flex-1 px-2" onPress={onMessage}>
          {`Message ${owner}`}
        </Button>
      </View>
    </CalmIn>
  );
}
