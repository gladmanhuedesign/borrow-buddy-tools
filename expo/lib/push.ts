import AsyncStorage from "@react-native-async-storage/async-storage";
import * as Notifications from "expo-notifications";
import { router } from "expo-router";
import { useEffect } from "react";
import { Platform } from "react-native";

import { registerPushDevice, unregisterPushDevice } from "./api.gen";
import { askNotificationPermission } from "./os/notifications";
import { requestIdFrom } from "./push-payload";

// Approval notifications go straight through Apple, so only iPhones register.
const supported = Platform.OS === "ios";
const DISMISSED = "hasit.notify-card.dismissed";
let registered: string | null = null;

/** Remembers this phone for the signed-in person, when notifications are allowed. Quiet when they are not. */
export async function registerThisPhone(): Promise<void> {
  if (!supported) return;
  try {
    const permission = await Notifications.getPermissionsAsync();
    if (!permission.granted) return;
    const { data } = await Notifications.getDevicePushTokenAsync();
    if (typeof data !== "string" || data === registered) return;
    await registerPushDevice({ token: data, platform: "ios" });
    registered = data;
  } catch {
    // No push in this build or no connection: the app works the same without it.
  }
}

/** Forgets this phone before signing out, so the next person does not get these notifications. */
export async function forgetThisPhone(): Promise<void> {
  const token = registered;
  registered = null;
  if (!token) return;
  await unregisterPushDevice({ token }).catch(() => {});
}

/** Shows Apple's own prompt, then registers the phone. */
export async function turnOnNotifications(): Promise<boolean> {
  const allowed = await askNotificationPermission().catch(() => false);
  if (allowed) await registerThisPhone();
  return allowed;
}

export const notifyCardDismissed = async () => (await AsyncStorage.getItem(DISMISSED)) === "1";
export const dismissNotifyCard = () => AsyncStorage.setItem(DISMISSED, "1");

/** Opens the request page when its notification is tapped, also when that tap opened the app. */
export function usePushOpen(signedIn: boolean): void {
  useEffect(() => {
    if (!supported || !signedIn) return;
    void registerThisPhone();
    let handled: string | null = null;
    const open = (response: Notifications.NotificationResponse | null) => {
      if (!response) return;
      const key = response.notification.request.identifier;
      const id = requestIdFrom(response.notification.request.content.data);
      if (!id || key === handled) return;
      handled = key;
      router.push({ pathname: "/request/[id]", params: { id } });
    };
    Notifications.getLastNotificationResponseAsync().then(open).catch(() => {});
    const subscription = Notifications.addNotificationResponseReceivedListener(open);
    return () => subscription.remove();
  }, [signedIn]);
}
