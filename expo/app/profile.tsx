import { Stack } from "expo-router";
import { Alert, Platform, ScrollView, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { Avatar } from "@/components/paper/Avatar";
import { Button } from "@/components/ui/Button";
import { Text } from "@/components/ui/Text";
import { useMe } from "@/lib/me";
import { useNotificationPermission } from "@/lib/os/notifications";
import { forgetThisPhone } from "@/lib/push";
import { signOut, useSession } from "@/lib/supabase-auth";
import { readable } from "@/lib/layout";
import { depth, useThemeColors } from "@/lib/theme";

function Row({ label, value, first = false }: { label: string; value: string; first?: boolean }) {
  return (
    <View>
      {first ? null : <View className="h-hairline bg-border" />}
      <View className="min-h-[52px] flex-row items-center justify-between gap-item py-item">
        <Text className="text-[15px] text-muted-foreground">{label}</Text>
        <Text className="flex-1 text-right font-jk-semibold text-[17px]">{value}</Text>
      </View>
    </View>
  );
}

export default function ProfileScreen() {
  const colors = useThemeColors();
  const insets = useSafeAreaInsets();
  const { me, loading, problem, reload } = useMe();
  const { session } = useSession();
  const email = session?.user.email ?? "";
  const notifications = useNotificationPermission();
  const leave = () => void forgetThisPhone().then(signOut);
  const name = me?.displayName ?? (loading ? "…" : "Your account");

  // Signing out is easy to tap by mistake, and there is no undo for it.
  const confirmSignOut = () => {
    if (Platform.OS === "web") {
      leave();
      return;
    }
    Alert.alert("Sign out?", "You'll need your email and password to sign in again.", [
      { text: "Cancel", style: "cancel" },
      { text: "Sign out", style: "destructive", onPress: leave },
    ]);
  };

  return (
    <ScrollView
      className="flex-1 bg-background"
      contentInsetAdjustmentBehavior="automatic"
      contentContainerStyle={{ paddingBottom: insets.bottom + 32 }}
    >
      <Stack.Screen
        options={{
          headerShown: true,
          title: "",
          headerBackTitle: "Back",
          headerTintColor: colors.foreground,
          headerShadowVisible: false,
          headerStyle: { backgroundColor: colors.background },
          contentStyle: { backgroundColor: colors.background },
        }}
      />
      <View className="px-margin pt-stack" style={readable}>
        <Text accessibilityRole="header" className="font-jk-extrabold text-[28px] leading-[34px]">
          Profile
        </Text>
        <View className="mt-group flex-row items-center gap-inset">
          <Avatar name={me?.displayName ?? "Me"} size={72} />
          <View className="flex-1">
            <Text className="font-jk-bold text-[22px] leading-[28px]">{name}</Text>
            {email ? <Text className="text-[15px] text-muted-foreground">{email}</Text> : null}
          </View>
        </View>
        {problem ? (
          <View className="mt-group">
            <Text className="text-[15px] leading-[21px] text-muted-foreground">
              {problem === "unavailable"
                ? "This preview can't reach your data. Open the main preview to see it."
                : "Your profile could not be loaded. Check your connection and try again."}
            </Text>
            {problem === "failed" ? (
              <Button variant="tinted" className="mt-item self-start" onPress={reload}>
                Try again
              </Button>
            ) : null}
          </View>
        ) : (
          <View className="mt-group rounded-card bg-card px-inset" style={depth.card}>
            <Row first label="Display Name" value={name} />
            <Row label="Email" value={email} />
            <Row label="My tools" value={me ? String(me.toolCount) : "…"} />
            <Row label="Groups" value={me ? String(me.groupCount) : "…"} />
          </View>
        )}
        {Platform.OS === "ios" && notifications.state === "denied" ? (
          <View className="mt-group gap-stack rounded-card bg-card p-inset" style={depth.card}>
            <Text className="font-jk-bold text-[17px]">Notifications are off</Text>
            <Text className="text-[15px] leading-[21px] text-muted-foreground">
              Turn them on in Settings to hear when a request is approved.
            </Text>
            <Button variant="tinted" className="self-start" onPress={notifications.openSettings}>
              Open Settings
            </Button>
          </View>
        ) : null}
        <Button variant="tinted" className="mt-group" onPress={confirmSignOut}>
          Sign out
        </Button>
      </View>
    </ScrollView>
  );
}
