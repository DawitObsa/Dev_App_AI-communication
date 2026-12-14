import { StyleSheet, Text } from "react-native";
import { DESIGN_TOKENS } from "@uac/design-tokens";
import { Card, CapabilityRow, Screen, ScreenState, SectionLabel } from "../../src/ui";

export default function OfflineScreen() {
  return (
    <Screen>
      <Text style={styles.eyebrow}>Offline availability</Text>
      <Text style={styles.title}>Stay clear when coverage changes.</Text>
      <Text style={styles.description}>Offline support will be shown only after compatible, tested models are installed.</Text>
      <ScreenState icon="◌" title="No language packs installed" description="Downloadable speech, translation, and synthesis models are planned for M7–M8." status="planned" />
      <Card style={styles.card}>
        <SectionLabel>Capability truth</SectionLabel>
        <CapabilityRow label="Offline translation" detail="No model installed" status="unavailable" />
        <CapabilityRow label="Offline speech" detail="No model installed" status="unavailable" />
        <CapabilityRow label="Local phrasebook" detail="Planned for M7" status="planned" />
      </Card>
    </Screen>
  );
}

const styles = StyleSheet.create({
  eyebrow: { color: DESIGN_TOKENS.colors.green, fontSize: 10, fontWeight: "700", letterSpacing: 1.5, textTransform: "uppercase", marginBottom: 10 },
  title: { color: DESIGN_TOKENS.colors.greenDeep, fontFamily: "Georgia", fontSize: 34, lineHeight: 40, letterSpacing: -0.8 },
  description: { color: DESIGN_TOKENS.colors.muted, fontSize: 14, lineHeight: 21, marginTop: 12 },
  card: { marginTop: 16 },
});
