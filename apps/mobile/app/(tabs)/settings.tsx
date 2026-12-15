import { router } from "expo-router";
import { useEffect, useState } from "react";
import { Pressable, StyleSheet, Switch, Text, TextInput, View } from "react-native";
import { DESIGN_TOKENS } from "@uac/design-tokens";
import { deleteAccount, revokeAllSessions, signOut, signedInUser, type MobileUser } from "../../src/api-client";
import { Card, Screen, SectionLabel } from "../../src/ui";

export default function SettingsScreen() {
  const [user, setUser] = useState<MobileUser | null>(null);
  const [password, setPassword] = useState("");
  const [confirmation, setConfirmation] = useState("");
  const [message, setMessage] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => { void signedInUser().then(setUser); }, []);

  async function runSignOut() {
    setBusy(true); setMessage(null);
    try { await signOut(); router.replace("/" as never); } catch (error) { setMessage(error instanceof Error ? error.message : "Unable to sign out."); } finally { setBusy(false); }
  }

  async function runRevokeAll() {
    setBusy(true); setMessage(null);
    try { await revokeAllSessions(); router.replace("/" as never); } catch (error) { setMessage(error instanceof Error ? error.message : "Unable to revoke sessions."); } finally { setBusy(false); }
  }

  async function runDelete() {
    if (confirmation !== "DELETE") { setMessage("Type DELETE to confirm account removal."); return; }
    setBusy(true); setMessage(null);
    try { await deleteAccount(password); router.replace("/" as never); } catch (error) { setMessage(error instanceof Error ? error.message : "Unable to delete the account."); } finally { setBusy(false); }
  }

  return (
    <Screen>
      <Text style={styles.eyebrow}>Translation settings</Text>
      <Text style={styles.title}>Make the assistant yours.</Text>
      <Text style={styles.description}>These controls are local UI foundations. They do not change provider behavior yet.</Text>
      <Card style={styles.card}>
        <SectionLabel>Conversation preferences</SectionLabel>
        <SettingRow label="Show original captions" description="Keep source speech visible beside translations." enabled />
        <SettingRow label="Ask before saving history" description="Require a choice before a conversation is stored." enabled />
        <SettingRow label="Use context repair prompts" description="Flag ambiguity instead of guessing." enabled />
      </Card>
      <Card style={styles.card}>
        <SectionLabel>Account and privacy</SectionLabel>
        {user ? <>
          <Text style={styles.accountText}>Signed in as {user.email}</Text>
          <Pressable accessibilityRole="button" disabled={busy} onPress={() => void runSignOut()} style={styles.accountButton}><Text style={styles.accountButtonText}>Sign out</Text></Pressable>
          <Pressable accessibilityRole="button" disabled={busy} onPress={() => void runRevokeAll()} style={styles.accountButton}><Text style={styles.accountButtonText}>Revoke all sessions</Text></Pressable>
          <Text style={styles.deleteTitle}>Delete account</Text>
          <Text style={styles.deleteDescription}>Re-enter your password and type DELETE to remove your account and associated personal data.</Text>
          <TextInput accessibilityLabel="Current password" secureTextEntry value={password} onChangeText={setPassword} placeholder="Current password" placeholderTextColor={DESIGN_TOKENS.colors.softMuted} style={styles.accountInput} />
          <TextInput accessibilityLabel="Delete confirmation" value={confirmation} onChangeText={setConfirmation} placeholder="Type DELETE" placeholderTextColor={DESIGN_TOKENS.colors.softMuted} style={styles.accountInput} />
          <Pressable accessibilityRole="button" disabled={busy} onPress={() => void runDelete()} style={styles.deleteButton}><Text style={styles.deleteButtonText}>Delete personal data</Text></Pressable>
        </> : <Pressable accessibilityRole="button" onPress={() => router.push("/auth" as never)} style={styles.accountButton}><Text style={styles.accountButtonText}>Sign in to manage your account</Text></Pressable>}
        {message ? <Text accessibilityRole="alert" style={styles.message}>{message}</Text> : null}
      </Card>
      <Card style={styles.card}>
        <SectionLabel>Accessibility</SectionLabel>
        <SettingRow label="Larger controls" description="Increase tap targets and readable text." />
        <SettingRow label="Arabic RTL layout" description="Use right-to-left presentation when Arabic is active." enabled />
        <Pressable accessibilityRole="button" style={styles.preferenceButton}>
          <Text style={styles.preferenceText}>Speech speed</Text><Text style={styles.preferenceValue}>Normal ›</Text>
        </Pressable>
      </Card>
    </Screen>
  );
}

function SettingRow({ label, description, enabled = false }: { label: string; description: string; enabled?: boolean }) {
  return (
    <View style={styles.settingRow}>
      <View style={styles.settingText}><Text style={styles.settingLabel}>{label}</Text><Text style={styles.settingDescription}>{description}</Text></View>
      <Switch value={enabled} onValueChange={() => undefined} accessibilityLabel={label} trackColor={{ false: "#d9e2db", true: "#a8d5b4" }} thumbColor={enabled ? DESIGN_TOKENS.colors.green : "#fff"} />
    </View>
  );
}

const styles = StyleSheet.create({
  eyebrow: { color: DESIGN_TOKENS.colors.green, fontSize: 10, fontWeight: "700", letterSpacing: 1.5, textTransform: "uppercase", marginBottom: 10 },
  title: { color: DESIGN_TOKENS.colors.greenDeep, fontFamily: "Georgia", fontSize: 34, lineHeight: 40, letterSpacing: -0.8 },
  description: { color: DESIGN_TOKENS.colors.muted, fontSize: 14, lineHeight: 21, marginTop: 12 },
  card: { marginTop: 16 },
  settingRow: { minHeight: 64, flexDirection: "row", alignItems: "center", gap: 14, borderTopWidth: 1, borderTopColor: "#edf0ed" },
  settingText: { flex: 1 },
  settingLabel: { color: DESIGN_TOKENS.colors.ink, fontSize: 13, fontWeight: "700", marginBottom: 4 },
  settingDescription: { color: DESIGN_TOKENS.colors.softMuted, fontSize: 11, lineHeight: 16 },
  preferenceButton: { minHeight: 55, borderTopWidth: 1, borderTopColor: "#edf0ed", flexDirection: "row", alignItems: "center", justifyContent: "space-between" },
  preferenceText: { color: DESIGN_TOKENS.colors.ink, fontSize: 13, fontWeight: "700" },
  preferenceValue: { color: DESIGN_TOKENS.colors.green, fontSize: 12, fontWeight: "700" },
  accountText: { color: DESIGN_TOKENS.colors.muted, fontSize: 12, lineHeight: 18, marginBottom: 8 },
  accountButton: { minHeight: 44, justifyContent: "center", borderTopWidth: 1, borderTopColor: "#edf0ed" },
  accountButtonText: { color: DESIGN_TOKENS.colors.green, fontSize: 13, fontWeight: "700" },
  deleteTitle: { color: "#8c4f3c", fontSize: 13, fontWeight: "700", marginTop: 16, marginBottom: 5 },
  deleteDescription: { color: DESIGN_TOKENS.colors.muted, fontSize: 11, lineHeight: 16, marginBottom: 10 },
  accountInput: { minHeight: 42, borderWidth: 1, borderColor: "#efd5ca", borderRadius: 8, paddingHorizontal: 11, color: DESIGN_TOKENS.colors.ink, backgroundColor: "#fffaf7", marginBottom: 9 },
  deleteButton: { minHeight: 44, alignItems: "center", justifyContent: "center", borderRadius: 8, backgroundColor: "#fff5f0", borderWidth: 1, borderColor: "#d9a895" },
  deleteButtonText: { color: "#8c4f3c", fontSize: 12, fontWeight: "700" },
  message: { marginTop: 10, padding: 10, borderRadius: 8, color: "#8b5f4f", backgroundColor: "#fff5f0", fontSize: 12, lineHeight: 18 },
});
