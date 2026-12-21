import type { CameraView as CameraViewType } from "expo-camera";
import { router, useLocalSearchParams } from "expo-router";
import { SymbolView } from "expo-symbols";
import { useEffect, useRef, useState } from "react";
import { FlatList, Linking, Pressable, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { ShotThumb } from "@/components/add-tool/ShotThumb";
import { CalmIn } from "@/components/motion/CalmIn";
import { shutter } from "@/lib/haptics";
import { PARTS } from "@/lib/motion-timings";
import { Button } from "@/components/ui/Button";
import { Text } from "@/components/ui/Text";
import { continueAfterPhotos } from "@/lib/add-tool";
import { addPhotos, retake, useDraftItems } from "@/lib/drafts";
import { Camera, NOT_IN_THIS_BUILD } from "@/lib/native-photo";
import { symbolProps } from "@/lib/symbols";
import { palette } from "@/lib/theme";

// Without the camera in this build there is nothing to ask for.
const useCameraPermission = Camera?.useCameraPermissions ?? (() => [null, async () => null] as const);

// The camera screen is always dark, like the phone's own camera, whatever the app's appearance.
const ink = palette.dark;

function Notice({ title, text, action }: { title: string; text: string; action?: { label: string; onPress: () => void } }) {
  return (
    <View className="flex-1 items-center justify-center gap-item px-group">
      <Text className="text-center font-jk-bold text-[20px]" style={{ color: ink.foreground }}>
        {title}
      </Text>
      <Text className="text-center text-[15px] leading-[21px]" style={{ color: ink.mutedForeground }}>
        {text}
      </Text>
      {action ? (
        <Button variant="tinted" className="mt-stack" onPress={action.onPress}>
          {action.label}
        </Button>
      ) : null}
    </View>
  );
}

/** Rapid camera: it stays open, and each shot drops into the tray along the bottom with its own status. */
function FlashOut() {
  const [gone, setGone] = useState(false);
  useEffect(() => {
    const timer = setTimeout(() => setGone(true), PARTS.shotToTray.flash[1]);
    return () => clearTimeout(timer);
  }, []);
  if (gone) return null;
  return (
    <View pointerEvents="none" testID="shutter-flash" style={{ position: "absolute", top: 0, left: 0, right: 0, bottom: 0 }}>
      <CalmIn kind="fade" length={PARTS.shotToTray.flash[1]} style={{ flex: 1, backgroundColor: ink.foreground, opacity: 0.5 }} />
    </View>
  );
}

export default function CameraScreen() {
  const { batch, retake: retakeKey } = useLocalSearchParams<{ batch: string; retake?: string }>();
  const insets = useSafeAreaInsets();
  const items = useDraftItems(batch);
  const camera = useRef<CameraViewType>(null);
  const [ready, setReady] = useState(false);
  const [busy, setBusy] = useState(false);
  const [flash, setFlash] = useState(0);
  const [permission, requestPermission] = useCameraPermission();
  const shots = items.filter((item) => !item.manual);

  const close = () => (router.canGoBack() ? router.back() : router.replace("/(tabs)/tools"));

  const shoot = async () => {
    if (!camera.current || busy) return;
    setBusy(true);
    shutter();
    setFlash((count) => count + 1);
    try {
      const picture = await camera.current.takePictureAsync({ quality: 0.9 });
      if (!picture) return;
      const shot = { uri: picture.uri, width: picture.width, height: picture.height };
      if (retakeKey) {
        void retake(retakeKey, shot);
        close();
      } else {
        addPhotos(batch, [shot]);
      }
    } catch {
      // The shutter can be pressed again.
    } finally {
      setBusy(false);
    }
  };

  let body;
  if (!Camera) {
    body = <Notice title="The camera isn't available" text={NOT_IN_THIS_BUILD} />;
  } else if (!permission) {
    body = <View className="flex-1" />;
  } else if (!permission.granted) {
    body = permission.canAskAgain ? (
      <Notice
        title="Photograph your tools"
        text="HasIt uses the camera to add a tool from its photo. Photos are only taken when you press the button."
        action={{ label: "Allow camera", onPress: () => void requestPermission() }}
      />
    ) : (
      <Notice
        title="The camera is turned off for HasIt"
        text="Turn it on in Settings, or go back and choose photos from your library instead."
        action={{ label: "Open Settings", onPress: () => void Linking.openSettings() }}
      />
    );
  } else {
    body = (
      <Camera.CameraView
        ref={camera}
        style={{ flex: 1 }}
        facing="back"
        onCameraReady={() => setReady(true)}
        accessibilityLabel="Camera"
      />
    );
  }

  return (
    <View className="flex-1" style={{ backgroundColor: ink.background }}>
      <View className="flex-1 overflow-hidden" style={{ marginTop: insets.top }}>
        {body}
        {flash > 0 ? (
          // The shutter's flash: it fades out by itself and never takes taps.
          <FlashOut key={flash} />
        ) : null}
        <View className="absolute left-0 right-0 top-0 flex-row items-center justify-between p-stack">
          <Pressable
            onPress={close}
            accessibilityRole="button"
            accessibilityLabel="Close camera"
            className="h-[44px] w-[44px] items-center justify-center rounded-full active:opacity-60"
            style={{ backgroundColor: "rgba(18,23,20,0.55)" }}
          >
            <SymbolView {...symbolProps("xmark")} size={18} tintColor={ink.foreground} />
          </Pressable>
          <View className="rounded-full px-item py-[6px]" style={{ backgroundColor: "rgba(18,23,20,0.55)" }}>
            <Text className="font-jk-semibold text-[13px]" style={{ color: ink.foreground }}>
              {retakeKey ? "Retake this photo" : "One tool per photo · fill the frame"}
            </Text>
          </View>
          <View className="w-[44px]" />
        </View>
      </View>

      <View style={{ paddingBottom: insets.bottom + 12 }}>
        {retakeKey ? null : (
          <FlatList
            horizontal
            data={shots}
            keyExtractor={(item) => item.key}
            showsHorizontalScrollIndicator={false}
            style={{ height: 80 }}
            contentContainerStyle={{ paddingHorizontal: 16, paddingTop: 12, gap: 8 }}
            accessibilityLabel={`Tray: ${shots.length} ${shots.length === 1 ? "photo" : "photos"}`}
            renderItem={({ item }) => <ShotThumb item={item} size={60} landing />}
            ListEmptyComponent={
              <Text className="py-[18px] text-[15px]" style={{ color: ink.mutedForeground }}>
                Your photos line up here.
              </Text>
            }
          />
        )}
        <View className="flex-row items-center px-margin pt-item">
          <View className="flex-1" />
          <Pressable
            onPress={shoot}
            disabled={!ready || busy}
            accessibilityRole="button"
            accessibilityLabel="Take photo"
            accessibilityState={{ disabled: !ready || busy }}
            className="h-[76px] w-[76px] items-center justify-center rounded-full border-4 active:opacity-70"
            style={{ borderColor: ink.foreground, opacity: ready ? 1 : 0.4 }}
          >
            <View className="h-[58px] w-[58px] rounded-full" style={{ backgroundColor: ink.foreground }} />
          </Pressable>
          <View className="flex-1 items-end">
            {!retakeKey && shots.length > 0 ? (
              <Pressable
                onPress={() => continueAfterPhotos(batch, shots.length)}
                accessibilityRole="button"
                accessibilityLabel={`Done, ${shots.length} ${shots.length === 1 ? "photo" : "photos"}`}
                className="min-h-[48px] items-center justify-center rounded-full px-margin active:opacity-80"
                style={{ backgroundColor: ink.brand }}
              >
                <Text className="font-jk-bold text-[17px]" style={{ color: ink.brandForeground }}>
                  {`Done · ${shots.length}`}
                </Text>
              </Pressable>
            ) : null}
          </View>
        </View>
      </View>
    </View>
  );
}
