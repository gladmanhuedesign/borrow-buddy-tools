import { requireOptionalNativeModule } from "expo";
import { File, Paths } from "expo-file-system";
import { Linking, Platform } from "react-native";

import { pickupCalendarFile } from "./calendar-file";

/** Hands the pickup day to the phone's calendar through the share sheet. False when this build can't. */
export async function addPickupToCalendar(event: { requestId: string; toolName: string; ownerName: string; date: string }): Promise<boolean> {
  const text = pickupCalendarFile(event);
  try {
    if (Platform.OS === "web") {
      await Linking.openURL(`data:text/calendar;charset=utf-8,${encodeURIComponent(text)}`);
      return true;
    }
    if (requireOptionalNativeModule("ExpoSharing") == null) return false;
    const Sharing = require("expo-sharing") as typeof import("expo-sharing");
    const file = new File(Paths.cache, "hasit-pickup.ics");
    if (file.exists) file.delete();
    file.create();
    file.write(text);
    await Sharing.shareAsync(file.uri, { mimeType: "text/calendar", UTI: "com.apple.ical.ics", dialogTitle: "Add to calendar" });
    return true;
  } catch {
    return false;
  }
}
