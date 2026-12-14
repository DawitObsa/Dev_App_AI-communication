import { Pressable, StyleSheet, Switch, Text, View } from "react-native";
import { DESIGN_TOKENS } from "@uac/design-tokens";
import { Card, Screen, SectionLabel } from "../../src/ui";

export default function SettingsScreen() {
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
});
