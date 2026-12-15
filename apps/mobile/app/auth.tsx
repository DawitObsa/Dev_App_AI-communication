import { router } from "expo-router";
import { useState, type ComponentProps } from "react";
import { Pressable, SafeAreaView, StyleSheet, Text, TextInput, View } from "react-native";
import { DESIGN_TOKENS } from "@uac/design-tokens";
import { confirmPasswordReset, requestPasswordReset, signIn, signUp } from "../src/api-client";

type Mode = "login" | "register" | "recovery";

export default function AuthScreen() {
  const [mode, setMode] = useState<Mode>("login");
  const [displayName, setDisplayName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [recoveryToken, setRecoveryToken] = useState("");
  const [recoveryRequested, setRecoveryRequested] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function submit() {
    setBusy(true); setMessage(null);
    try {
      if (mode === "recovery") {
        if (!recoveryRequested) {
          setMessage((await requestPasswordReset(email)).message);
          setRecoveryRequested(true);
        } else {
          setMessage((await confirmPasswordReset(recoveryToken, password)).message);
          setMode("login"); setRecoveryRequested(false); setRecoveryToken(""); setPassword("");
        }
        return;
      }
      if (mode === "login") await signIn({ email, password });
      else await signUp({ displayName, email, password });
      router.replace("/(tabs)" as never);
    } catch (error) { setMessage(error instanceof Error ? error.message : "Unable to complete authentication."); }
    finally { setBusy(false); }
  }

  return (
    <SafeAreaView style={styles.safeArea}>
      <View style={styles.container}>
        <Pressable accessibilityRole="button" onPress={() => router.back()}><Text style={styles.back}>‹ Back</Text></Pressable>
        <View style={styles.brandRow}><View style={styles.brandMark}><Text style={styles.brandMarkText}>U</Text></View><View><Text style={styles.brandName}>Universal</Text><Text style={styles.brandCaption}>meaning, connected</Text></View></View>
        <Text style={styles.eyebrow}>Private workspace access</Text>
        <Text style={styles.title}>{mode === "login" ? "Return to your workspace." : mode === "register" ? "Create your workspace." : "Recover your workspace."}</Text>
        <View style={styles.form}>
          {mode === "register" ? <Field label="Display name" value={displayName} onChangeText={setDisplayName} autoComplete="name" /> : null}
          <Field label="Email" value={email} onChangeText={setEmail} autoComplete="email" keyboardType="email-address" />
          {mode === "recovery" && recoveryRequested ? <Field label="Recovery token" value={recoveryToken} onChangeText={setRecoveryToken} autoComplete="one-time-code" /> : null}
          {mode !== "recovery" || recoveryRequested ? <Field label={mode === "recovery" ? "New password" : "Password"} value={password} onChangeText={setPassword} autoComplete={mode === "login" ? "password" : "password-new"} secureTextEntry /> : null}
          <Pressable accessibilityRole="button" disabled={busy} onPress={() => void submit()} style={({ pressed }) => [styles.primaryButton, pressed && styles.pressed, busy && styles.disabled]}><Text style={styles.primaryButtonText}>{busy ? "Working…" : mode === "login" ? "Sign in" : mode === "register" ? "Create account" : recoveryRequested ? "Set new password" : "Request recovery"}</Text></Pressable>
          {message ? <Text accessibilityRole="alert" style={styles.message}>{message}</Text> : null}
          {mode === "login" ? <Pressable accessibilityRole="button" onPress={() => { setMode("recovery"); setMessage(null); }}><Text style={styles.switch}>Forgot password?</Text></Pressable> : null}
          <Pressable accessibilityRole="button" onPress={() => { setMode(mode === "login" || mode === "recovery" ? "register" : "login"); setRecoveryRequested(false); setMessage(null); }}><Text style={styles.switch}>{mode === "register" ? "Already have an account? Sign in" : "Need an account? Create one"}</Text></Pressable>
        </View>
        <Text style={styles.note}>Mobile sessions use the operating system’s secure credential storage. AI services and raw audio remain disabled in this milestone.</Text>
      </View>
    </SafeAreaView>
  );
}

function Field({ label, ...props }: { label: string } & ComponentProps<typeof TextInput>) {
  return <View style={styles.field}><Text style={styles.label}>{label}</Text><TextInput {...props} autoCapitalize="none" style={styles.input} placeholderTextColor={DESIGN_TOKENS.colors.softMuted} /></View>;
}

const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: DESIGN_TOKENS.colors.canvas },
  container: { flex: 1, padding: 24, paddingTop: 20 },
  back: { color: DESIGN_TOKENS.colors.muted, fontSize: 13, marginBottom: 28 },
  brandRow: { flexDirection: "row", alignItems: "center", gap: 11, marginBottom: 40 },
  brandMark: { width: 39, height: 39, borderRadius: 13, borderBottomLeftRadius: 4, backgroundColor: DESIGN_TOKENS.colors.greenDeep, alignItems: "center", justifyContent: "center" },
  brandMarkText: { color: "#fff", fontFamily: "Georgia", fontSize: 20, fontWeight: "700" },
  brandName: { color: DESIGN_TOKENS.colors.ink, fontFamily: "Georgia", fontSize: 18, fontWeight: "700" },
  brandCaption: { color: DESIGN_TOKENS.colors.softMuted, fontSize: 10, letterSpacing: 1, textTransform: "uppercase", marginTop: 2 },
  eyebrow: { color: DESIGN_TOKENS.colors.green, fontSize: 10, fontWeight: "700", letterSpacing: 1.4, textTransform: "uppercase", marginBottom: 9 },
  title: { color: DESIGN_TOKENS.colors.greenDeep, fontFamily: "Georgia", fontSize: 34, lineHeight: 39, letterSpacing: -0.8, marginBottom: 25 },
  form: { gap: 16 },
  field: { gap: 7 },
  label: { color: DESIGN_TOKENS.colors.ink, fontSize: 12, fontWeight: "700" },
  input: { minHeight: 44, borderWidth: 1, borderColor: DESIGN_TOKENS.colors.line, borderRadius: 8, paddingHorizontal: 12, color: DESIGN_TOKENS.colors.ink, backgroundColor: "#fbfcfa", fontSize: 14 },
  primaryButton: { minHeight: 48, borderRadius: 8, backgroundColor: DESIGN_TOKENS.colors.greenDeep, alignItems: "center", justifyContent: "center", marginTop: 6 },
  primaryButtonText: { color: "#fff", fontSize: 14, fontWeight: "700" },
  pressed: { opacity: .72 }, disabled: { opacity: .55 },
  message: { color: "#8b5f4f", backgroundColor: "#fff5f0", borderRadius: 8, padding: 10, fontSize: 12, lineHeight: 18 },
  switch: { color: DESIGN_TOKENS.colors.green, fontSize: 12, fontWeight: "700", textAlign: "center" },
  note: { color: DESIGN_TOKENS.colors.softMuted, fontSize: 10, lineHeight: 16, marginTop: 28 },
});
