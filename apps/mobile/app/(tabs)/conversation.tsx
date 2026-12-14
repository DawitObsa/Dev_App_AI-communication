import { router } from "expo-router";
import { StyleSheet, Text, View } from "react-native";
import { DESIGN_TOKENS } from "@uac/design-tokens";
import { Card, Screen, ScreenState, SectionLabel } from "../../src/ui";

export default function ConversationScreen() {
  return (
    <Screen>
      <Text style={styles.eyebrow}>Voice conversation</Text>
      <Text style={styles.title}>Make space for both voices.</Text>
      <Text style={styles.description}>This workspace is ready for a verified speech and translation provider.</Text>
      <Card style={styles.pairCard}>
        <SectionLabel>Language direction</SectionLabel>
        <View style={styles.pairRow}><Text style={styles.pairText}>العربية</Text><Text style={styles.arrow}>↔</Text><Text style={styles.pairText}>Afaan Oromoo</Text></View>
        <Text style={styles.pairHint}>Original audio and translated captions will remain distinguishable.</Text>
      </Card>
      <ScreenState icon="◉" title="No conversation started" description="Push-to-talk and conversational mode will appear after an approved provider is connected in M5." status="not-configured" action={{ label: "Review language options", onPress: () => router.push("/language-picker" as never) }} />
      <Card style={styles.noteCard}>
        <Text style={styles.noteTitle}>Conversation repair</Text>
        <Text style={styles.noteText}>Low-confidence recognition should ask for clarification instead of inventing speech.</Text>
      </Card>
    </Screen>
  );
}

const styles = StyleSheet.create({
  eyebrow: { color: DESIGN_TOKENS.colors.green, fontSize: 10, fontWeight: "700", letterSpacing: 1.5, textTransform: "uppercase", marginBottom: 10 },
  title: { color: DESIGN_TOKENS.colors.greenDeep, fontFamily: "Georgia", fontSize: 34, lineHeight: 40, letterSpacing: -0.8 },
  description: { color: DESIGN_TOKENS.colors.muted, fontSize: 14, lineHeight: 21, marginTop: 12 },
  pairCard: { marginTop: 22 },
  pairRow: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: 8 },
  pairText: { color: DESIGN_TOKENS.colors.ink, fontSize: 14, fontWeight: "700", flexShrink: 1 },
  arrow: { color: DESIGN_TOKENS.colors.green, fontSize: 18 },
  pairHint: { color: DESIGN_TOKENS.colors.softMuted, fontSize: 11, lineHeight: 16, marginTop: 14 },
  noteCard: { marginTop: 14, backgroundColor: "#f2effb", borderColor: "#e2def8" },
  noteTitle: { color: "#716da8", fontSize: 12, fontWeight: "700", marginBottom: 7 },
  noteText: { color: "#5b587d", fontFamily: "Georgia", fontSize: 15, lineHeight: 21 },
});
