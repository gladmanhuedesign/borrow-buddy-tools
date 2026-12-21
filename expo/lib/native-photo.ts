import { requireOptionalNativeModule } from "expo";
import { Platform } from "react-native";

// These packages arrive with the next build of the app. Until the installed build has them,
// the screens that need them say so instead of crashing at launch.
const has = (nativeModule: string) => Platform.OS === "web" || requireOptionalNativeModule(nativeModule) != null;

export const Camera = has("ExpoCamera") ? (require("expo-camera") as typeof import("expo-camera")) : null;
export const ImagePicker = has("ExponentImagePicker")
  ? (require("expo-image-picker") as typeof import("expo-image-picker"))
  : null;
export const ImageManipulator = has("ExpoImageManipulator")
  ? (require("expo-image-manipulator") as typeof import("expo-image-manipulator"))
  : null;

export const NOT_IN_THIS_BUILD = "This needs a newer build of the app.";
