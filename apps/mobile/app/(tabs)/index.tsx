import { router } from "expo-router";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { DESIGN_TOKENS } from "@uac/design-tokens";
import { getCapabilitySummaries } from "@uac/language-registry";
import { Card, CapabilityRow, PrimaryButton, Screen, SectionLabel, ScreenState } from "../../src/ui";

export default function DashboardScreen() {
  const capabilities = getCapabilitySummaries("ar", "om");
  return (
    <Screen>
      <View style={styles.headerRow}>
        <View>
          <Text style={styles.greeting}>Your communication space</Text>
          <Text style={styles.title}>Talk with meaning.</Text>
        </View>
        <Pressable accessibilityRole="button" accessibilityLabel="Open account" onPress={() => router.push("/auth" as never)} style={styles.avatar}><Text style={styles.avatarText}>D</Text></Pressable>
      </View>
      <Text style={styles.description}>Start with a language pair and choose how you want to communicate.</Text>

      <Card style={styles.languageCard}>
        <SectionLabel>Flagship language experience</SectionLabel>
        <Pressable accessibilityRole="button" onPress={() => router.push("/language-picker" as never)} style={styles.languageRow}>
          <View style={styles.languageBadge}><Text style={styles.languageBadgeText}>AR</Text></View>
          <View style={styles.languageText}><Text style={styles.languageName}>Arabic</Text><Text style={styles.languageNative}>العربية · RTL ready</Text></View>
          <Text style={styles.chevron}>›</Text>
        </Pressable>
        <View style={styles.swap}><Text>↕</Text></View>
        <Pressable accessibilityRole="button" onPress={() => router.push("/language-picker" as never)} style={styles.languageRow}>
          <View style={[styles.languageBadge, styles.oromoBadge]}><Text style={[styles.languageBadgeText, styles.oromoBadgeText]}>OM</Text></View>
          <View style={styles.languageText}><Text style={styles.languageName}>Afaan Oromoo</Text><Text style={styles.languageNative}>Flagship direction</Text></View>
          <Text style={styles.chevron}>›</Text>
        </Pressable>
        <Text style={styles.disclaimer}>Language presence does not imply AI capability availability.</Text>
      </Card>

      <PrimaryButton label="Open voice conversation" onPress={() => router.push("/conversation" as never)} />

      <View style={styles.sectionHeader}><SectionLabel>Capability truth</SectionLabel><Text style={styles.registryLabel}>M2 registry</Text></View>
      <Card>
        {capabilities.filter((capability) => ["text-translation", "speech-recognition", "offline-translation", "in-app-calls"].includes(capability.id)).map((capability) => <CapabilityRow key={capability.id} label={capability.label} detail={capability.detail} status={capability.status} />)}
      </Card>

      <ScreenState icon="✦" title="When meaning is uncertain, ask." description="Universal is designed to show uncertainty rather than invent an answer." status="planned" />
    </Screen>
  );
}

const styles = StyleSheet.create({
  headerRow: { flexDirection: "row", justifyContent: "space-between", alignItems: "flex-start", marginBottom: 10 },
  greeting: { color: DESIGN_TOKENS.colors.green, fontSize: 10, fontWeight: "700", letterSpacing: 1.3, textTransform: "uppercase", marginBottom: 8 },
  title: { color: DESIGN_TOKENS.colors.greenDeep, fontFamily: "Georgia", fontSize: 35, letterSpacing: -1 },
  description: { color: DESIGN_TOKENS.colors.muted, fontSize: 14, lineHeight: 21, marginBottom: 22, maxWidth: 320 },
  avatar: { width: 36, height: 36, borderRadius: 18, backgroundColor: "#8caaa0", alignItems: "center", justifyContent: "center" },
  avatarText: { color: "#fff", fontSize: 13, fontWeight: "700" },
  languageCard: { marginBottom: 12 },
  languageRow: { flexDirection: "row", alignItems: "center", paddingVertical: 11 },
  languageBadge: { width: 38, height: 38, borderRadius: 11, backgroundColor: "#94bfa2", alignItems: "center", justifyContent: "center" },
  languageBadgeText: { color: "#fff", fontSize: 10, fontWeight: "800" },
  oromoBadge: { backgroundColor: "#e8d7a9" },
  oromoBadgeText: { color: "#315c49" },
  languageText: { flex: 1, marginLeft: 12 },
  languageName: { color: DESIGN_TOKENS.colors.ink, fontSize: 14, fontWeight: "700", marginBottom: 3 },
  languageNative: { color: DESIGN_TOKENS.colors.softMuted, fontSize: 11 },
  chevron: { color: DESIGN_TOKENS.colors.green, fontSize: 25 },
  swap: { alignSelf: "center", width: 26, height: 26, borderRadius: 13, borderWidth: 1, borderColor: "#d5e3d8", backgroundColor: "#fff", alignItems: "center", justifyContent: "center", marginVertical: -2 },
  swapText: { color: DESIGN_TOKENS.colors.green },
  disclaimer: { color: DESIGN_TOKENS.colors.softMuted, fontSize: 10, lineHeight: 15, marginTop: 8 },
  sectionHeader: { marginTop: 28, flexDirection: "row", justifyContent: "space-between" },
  registryLabel: { color: DESIGN_TOKENS.colors.softMuted, fontSize: 10, marginTop: 1 },
});
