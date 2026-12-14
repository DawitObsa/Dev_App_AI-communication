import { router } from "expo-router";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { LANGUAGE_OPTIONS } from "@uac/contracts";
import { DESIGN_TOKENS } from "@uac/design-tokens";
import { Screen } from "../src/ui";

export default function LanguagePickerScreen() {
  return (
    <Screen>
      <View style={styles.headerRow}>
        <View><Text style={styles.eyebrow}>Language selection</Text><Text style={styles.title}>Choose your voices.</Text></View>
        <Pressable accessibilityRole="button" accessibilityLabel="Close language selection" onPress={() => router.back()} style={styles.closeButton}><Text style={styles.closeText}>×</Text></Pressable>
      </View>
      <Text style={styles.description}>The language registry will report exact AI capabilities in M2.</Text>
      <View style={styles.list}>
        {LANGUAGE_OPTIONS.map((language) => (
          <Pressable key={language.code} accessibilityRole="button" onPress={() => router.back()} style={({ pressed }) => [styles.languageRow, pressed && styles.pressed]}>
            <View style={styles.languageBadge}><Text style={styles.languageBadgeText}>{language.code.toUpperCase()}</Text></View>
            <View style={styles.languageText}><Text style={styles.languageName}>{language.name}</Text><Text style={styles.languageNative}>{language.nativeName} · {language.direction === "rtl" ? "RTL" : "LTR"}</Text></View>
            <Text style={styles.chevron}>›</Text>
          </Pressable>
        ))}
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  headerRow: { flexDirection: "row", justifyContent: "space-between", gap: 12 },
  eyebrow: { color: DESIGN_TOKENS.colors.green, fontSize: 10, fontWeight: "700", letterSpacing: 1.5, textTransform: "uppercase", marginBottom: 10 },
  title: { color: DESIGN_TOKENS.colors.greenDeep, fontFamily: "Georgia", fontSize: 32, lineHeight: 38, letterSpacing: -0.8 },
  closeButton: { width: 34, height: 34, borderRadius: 17, backgroundColor: "#edf5ee", alignItems: "center", justifyContent: "center" },
  closeText: { color: DESIGN_TOKENS.colors.greenDeep, fontSize: 25, lineHeight: 25 },
  description: { color: DESIGN_TOKENS.colors.muted, fontSize: 14, lineHeight: 21, marginTop: 12, marginBottom: 18 },
  list: { backgroundColor: DESIGN_TOKENS.colors.surface, borderColor: DESIGN_TOKENS.colors.line, borderWidth: 1, borderRadius: DESIGN_TOKENS.radii.lg, paddingHorizontal: 16 },
  languageRow: { minHeight: 68, flexDirection: "row", alignItems: "center", borderBottomWidth: 1, borderBottomColor: "#edf0ed", gap: 12 },
  pressed: { opacity: 0.65 },
  languageBadge: { width: 38, height: 38, borderRadius: 11, backgroundColor: "#94bfa2", alignItems: "center", justifyContent: "center" },
  languageBadgeText: { color: "#fff", fontSize: 10, fontWeight: "800" },
  languageText: { flex: 1 },
  languageName: { color: DESIGN_TOKENS.colors.ink, fontSize: 14, fontWeight: "700", marginBottom: 3 },
  languageNative: { color: DESIGN_TOKENS.colors.softMuted, fontSize: 11 },
  chevron: { color: DESIGN_TOKENS.colors.green, fontSize: 25 },
});
