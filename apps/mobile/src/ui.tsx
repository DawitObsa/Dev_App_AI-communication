import type { ReactNode } from "react";
import { Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { DESIGN_TOKENS } from "@uac/design-tokens";
import type { CapabilityStatus } from "@uac/contracts";

const colors = DESIGN_TOKENS.colors;

export function Screen({ children, scroll = true }: { children: ReactNode; scroll?: boolean }) {
  const content = <View style={styles.screenContent}>{children}</View>;

  return scroll ? (
    <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
      {content}
    </ScrollView>
  ) : (
    content
  );
}

export function SectionLabel({ children }: { children: ReactNode }) {
  return <Text style={styles.sectionLabel}>{children}</Text>;
}

export function Card({ children, style }: { children: ReactNode; style?: object }) {
  return <View style={[styles.card, style]}>{children}</View>;
}

export function PrimaryButton({ label, onPress }: { label: string; onPress: () => void }) {
  return (
    <Pressable accessibilityRole="button" onPress={onPress} style={({ pressed }) => [styles.primaryButton, pressed && styles.pressed]}>
      <Text style={styles.primaryButtonText}>{label}</Text>
      <Text style={styles.primaryButtonArrow}>↗</Text>
    </Pressable>
  );
}

export function SecondaryButton({ label, onPress }: { label: string; onPress: () => void }) {
  return (
    <Pressable accessibilityRole="button" onPress={onPress} style={({ pressed }) => [styles.secondaryButton, pressed && styles.pressed]}>
      <Text style={styles.secondaryButtonText}>{label}</Text>
    </Pressable>
  );
}

export function ScreenState({
  icon,
  title,
  description,
  status = "unavailable",
  action,
}: {
  icon: string;
  title: string;
  description: string;
  status?: CapabilityStatus;
  action?: { label: string; onPress: () => void };
}) {
  return (
    <Card style={styles.stateCard}>
      <View style={[styles.stateIcon, status === "planned" && styles.plannedIcon]}><Text style={styles.stateIconText}>{icon}</Text></View>
      <Text style={styles.stateTitle}>{title}</Text>
      <Text style={styles.stateDescription}>{description}</Text>
      {action ? <SecondaryButton label={action.label} onPress={action.onPress} /> : null}
    </Card>
  );
}

export function CapabilityRow({ label, detail, status }: { label: string; detail: string; status: CapabilityStatus }) {
  const indicatorColor = status === "planned" ? colors.warning : status === "available" ? colors.success : "#b8c7be";

  return (
    <View style={styles.capabilityRow}>
      <View style={[styles.capabilityDot, { backgroundColor: indicatorColor }]} />
      <View style={styles.capabilityText}>
        <Text style={styles.capabilityLabel}>{label}</Text>
        <Text style={styles.capabilityDetail}>{detail}</Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  screenContent: { width: "100%", maxWidth: 680, alignSelf: "center", paddingHorizontal: 20 },
  scrollContent: { paddingTop: 18, paddingBottom: 35 },
  sectionLabel: { color: colors.green, fontSize: 10, fontWeight: "700", letterSpacing: 1.5, textTransform: "uppercase", marginBottom: 8 },
  card: { backgroundColor: colors.surface, borderColor: colors.line, borderRadius: DESIGN_TOKENS.radii.lg, borderWidth: 1, padding: 18, shadowColor: colors.greenDeep, shadowOpacity: 0.05, shadowRadius: 16, shadowOffset: { width: 0, height: 8 }, elevation: 1 },
  primaryButton: { minHeight: 50, borderRadius: DESIGN_TOKENS.radii.md, backgroundColor: colors.greenDeep, flexDirection: "row", alignItems: "center", justifyContent: "space-between", paddingHorizontal: 17, marginTop: 8 },
  primaryButtonText: { color: "#fff", fontSize: 14, fontWeight: "700" },
  primaryButtonArrow: { color: "#fff", fontSize: 18 },
  secondaryButton: { minHeight: 42, borderRadius: DESIGN_TOKENS.radii.md, borderWidth: 1, borderColor: "#dce8df", backgroundColor: "#f9fcf9", paddingHorizontal: 14, alignItems: "center", justifyContent: "center", marginTop: 14 },
  secondaryButtonText: { color: "#476a5b", fontSize: 12, fontWeight: "700" },
  pressed: { opacity: 0.72 },
  stateCard: { alignItems: "center", marginTop: 14 },
  stateIcon: { width: 56, height: 56, borderRadius: 28, backgroundColor: "#eef8f0", borderWidth: 1, borderColor: "#c9e6d1", alignItems: "center", justifyContent: "center", marginBottom: 14 },
  plannedIcon: { backgroundColor: "#f2effb", borderColor: "#d9d4f2" },
  stateIconText: { color: colors.green, fontSize: 20 },
  stateTitle: { color: colors.greenDeep, fontFamily: "Georgia", fontSize: 20, marginBottom: 8, textAlign: "center" },
  stateDescription: { color: colors.muted, fontSize: 13, lineHeight: 20, textAlign: "center", maxWidth: 320 },
  capabilityRow: { flexDirection: "row", alignItems: "center", gap: 10, paddingVertical: 12, borderTopWidth: 1, borderTopColor: "#edf0ed" },
  capabilityDot: { width: 8, height: 8, borderRadius: 4 },
  capabilityText: { flex: 1 },
  capabilityLabel: { color: "#496057", fontSize: 13, marginBottom: 3 },
  capabilityDetail: { color: colors.softMuted, fontSize: 11 },
});
