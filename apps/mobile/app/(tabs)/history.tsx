import { StyleSheet, Text } from "react-native";
import { DESIGN_TOKENS } from "@uac/design-tokens";
import { Screen, ScreenState } from "../../src/ui";

export default function HistoryScreen() {
  return (
    <Screen>
      <Text style={styles.eyebrow}>Conversation history</Text>
      <Text style={styles.title}>Your words stay yours.</Text>
      <Text style={styles.description}>History will appear here only when you choose to keep it.</Text>
      <ScreenState icon="↺" title="No saved conversations" description="There is no local conversation history yet. Raw audio is not retained by default." status="unavailable" />
    </Screen>
  );
}

const styles = StyleSheet.create({
  eyebrow: { color: DESIGN_TOKENS.colors.green, fontSize: 10, fontWeight: "700", letterSpacing: 1.5, textTransform: "uppercase", marginBottom: 10 },
  title: { color: DESIGN_TOKENS.colors.greenDeep, fontFamily: "Georgia", fontSize: 34, lineHeight: 40, letterSpacing: -0.8 },
  description: { color: DESIGN_TOKENS.colors.muted, fontSize: 14, lineHeight: 21, marginTop: 12 },
});
