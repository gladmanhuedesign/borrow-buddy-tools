import { useRef, useState } from "react";
import { KeyboardAvoidingView, Platform, ScrollView, type TextInputInstance, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { HasItLogo } from "@/components/paper/HasItLogo";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { Text } from "@/components/ui/Text";
import { readable } from "@/lib/layout";
import { signIn } from "@/lib/supabase-auth";
import { depth } from "@/lib/theme";

export default function SignInScreen() {
  const insets = useSafeAreaInsets();
  const passwordField = useRef<TextInputInstance>(null);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState<string | null>(null);

  const submit = async () => {
    if (busy) return;
    if (!email.trim() || !password) {
      setProblem("Enter your email and password.");
      return;
    }
    setBusy(true);
    setProblem(null);
    try {
      await signIn(email.trim(), password);
      // The app switches to the home screen as soon as the session arrives.
    } catch (error) {
      const invalid = error instanceof Error && /invalid login credentials/i.test(error.message);
      setProblem(
        invalid ? "That email and password don't match an account." : "Sign-in didn't work. Check your connection and try again.",
      );
      setBusy(false);
    }
  };

  return (
    <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === "ios" ? "padding" : "height"}>
      <ScrollView
        className="flex-1 bg-background"
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={{ flexGrow: 1, justifyContent: "center", paddingTop: insets.top + 24, paddingBottom: insets.bottom + 24 }}
      >
        <View className="px-margin" style={readable}>
          <HasItLogo size={22} className="mb-inline" />
          <Text accessibilityRole="header" className="mt-inline font-jk-extrabold text-[34px] leading-[40px]">
            Sign in
          </Text>
          <Text className="mt-stack text-[15px] leading-[21px] text-muted-foreground">
            Use the same email and password as on the website.
          </Text>

          <View className="mt-group gap-item rounded-card bg-card p-inset" style={depth.card}>
            <View className="gap-inline">
              <Text className="font-jk-semibold text-[15px]">Email</Text>
              <Input
                value={email}
                onChangeText={setEmail}
                accessibilityLabel="Email"
                placeholder="you@example.com"
                autoCapitalize="none"
                autoCorrect={false}
                autoComplete="email"
                keyboardType="email-address"
                textContentType="emailAddress"
                returnKeyType="next"
                onSubmitEditing={() => passwordField.current?.focus()}
              />
            </View>
            <View className="gap-inline">
              <Text className="font-jk-semibold text-[15px]">Password</Text>
              <Input
                ref={passwordField}
                value={password}
                onChangeText={setPassword}
                accessibilityLabel="Password"
                placeholder="Your password"
                secureTextEntry
                autoCapitalize="none"
                autoComplete="current-password"
                textContentType="password"
                returnKeyType="go"
                onSubmitEditing={submit}
              />
            </View>
            {problem ? (
              <Text accessibilityLiveRegion="polite" className="font-jk-semibold text-[15px] leading-[21px] text-danger">
                {problem}
              </Text>
            ) : null}
            <Button onPress={submit} disabled={busy} className={busy ? "opacity-60" : undefined}>
              {busy ? "Signing in…" : "Sign in"}
            </Button>
          </View>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}
