import { router } from "expo-router";
import { SafeAreaView, StyleSheet, Text, View } from "react-native";
import { DESIGN_TOKENS } from "@uac/design-tokens";
import { PrimaryButton } from "../src/ui";

export default function WelcomeScreen() {
  return (
    <SafeAreaView style={styles.safeArea}>
      <View style={styles.container}>
        <View style={styles.brandRow}>
          <View style={styles.brandMark}><Text style={styles.brandMarkText}>U</Text></View>
          <View>
            <Text style={styles.brandName}>Universal</Text>
            <Text style={styles.brandCaption}>meaning, connected</Text>
          </View>
        </View>
        <View style={styles.hero}>
          <Text style={styles.eyebrow}>A calmer way to connect</Text>
          <Text style={styles.title}>Understand every voice.</Text>
          <Text style={styles.description}>A privacy-first communication space, beginning with Arabic and Afaan Oromoo.</Text>
          <View style={styles.orbit}><Text style={styles.orbitText}>↔</Text></View>
        </View>
        <View>
          <PrimaryButton label="Enter your workspace" onPress={() => router.replace("/(tabs)" as never)} />
          <Text style={styles.disclaimer}>Your languages and privacy choices stay in your control.</Text>
        </View>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: DESIGN_TOKENS.colors.canvas },
  container: { flex: 1, paddingHorizontal: 24, paddingTop: 20, paddingBottom: 26, justifyContent: "space-between" },
  brandRow: { flexDirection: "row", alignItems: "center", gap: 11 },
  brandMark: { width: 39, height: 39, borderRadius: 13, borderBottomLeftRadius: 4, backgroundColor: DESIGN_TOKENS.colors.greenDeep, alignItems: "center", justifyContent: "center" },
  brandMarkText: { color: "#fff", fontFamily: "Georgia", fontSize: 20, fontWeight: "700" },
  brandName: { color: DESIGN_TOKENS.colors.ink, fontFamily: "Georgia", fontSize: 18, fontWeight: "700" },
  brandCaption: { color: DESIGN_TOKENS.colors.softMuted, fontSize: 10, letterSpacing: 1, textTransform: "uppercase", marginTop: 2 },
  hero: { alignItems: "center", marginTop: 30 },
  eyebrow: { color: DESIGN_TOKENS.colors.green, fontSize: 11, fontWeight: "700", letterSpacing: 1.4, textTransform: "uppercase", marginBottom: 16, textAlign: "center" },
  title: { color: DESIGN_TOKENS.colors.greenDeep, fontFamily: "Georgia", fontSize: 44, lineHeight: 48, letterSpacing: -1.2, textAlign: "center", maxWidth: 340 },
  description: { color: DESIGN_TOKENS.colors.muted, fontSize: 16, lineHeight: 24, textAlign: "center", maxWidth: 315, marginTop: 16 },
  orbit: { width: 105, height: 105, borderRadius: 53, backgroundColor: "#eef8f0", borderWidth: 1, borderColor: "#c9e6d1", alignItems: "center", justifyContent: "center", marginTop: 45, shadowColor: DESIGN_TOKENS.colors.green, shadowOpacity: .08, shadowRadius: 0, elevation: 1 },
  orbitText: { color: DESIGN_TOKENS.colors.green, fontSize: 42, fontWeight: "300" },
  disclaimer: { color: DESIGN_TOKENS.colors.softMuted, fontSize: 11, lineHeight: 17, textAlign: "center", marginTop: 14 },
});
