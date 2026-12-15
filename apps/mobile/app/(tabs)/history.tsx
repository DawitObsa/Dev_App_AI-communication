import { useEffect, useState } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { DESIGN_TOKENS } from "@uac/design-tokens";
import { getConversation, listConversations, signedInUser, type Conversation, type Message, type MobileUser } from "../../src/api-client";
import { Card, Screen, ScreenState } from "../../src/ui";
import { router } from "expo-router";

export default function HistoryScreen() {
  const [user, setUser] = useState<MobileUser | null>(null);
  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [messages, setMessages] = useState<Message[]>([]);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  async function loadHistory() {
    setLoading(true);
    try {
      const currentUser = await signedInUser();
      setUser(currentUser);
      if (currentUser) setConversations(await listConversations());
    } catch {
      setConversations([]);
    } finally {
      setLoading(false);
    }
  }

  async function selectConversation(conversation: Conversation) {
    setSelectedId(conversation.id);
    const response = await getConversation(conversation.id);
    setMessages(response.messages);
  }

  // The API request is an external synchronization for this screen's history state.
  // eslint-disable-next-line react-hooks/set-state-in-effect
  useEffect(() => { void loadHistory(); }, []);

  return (
    <Screen>
      <Text style={styles.eyebrow}>Conversation history</Text>
      <Text style={styles.title}>Your words stay yours.</Text>
      <Text style={styles.description}>History is loaded from your authenticated account and remains owner-scoped.</Text>
      {loading ? <ScreenState icon="…" title="Loading your history" description="Retrieving saved conversations from the local API." /> : !user ? <ScreenState icon="◌" title="Sign in to view history" description="Saved conversations are private to the authenticated account that owns them." status="unavailable" action={{ label: "Open sign in", onPress: () => router.push("/auth" as never) }} /> : conversations.length === 0 ? <ScreenState icon="↺" title="No saved conversations" description="There is no saved conversation history yet. Raw audio is not retained by default." status="unavailable" action={{ label: "Open conversation", onPress: () => router.push("/(tabs)/conversation" as never) }} /> : <>
        <Card style={styles.listCard}>{conversations.map((conversation) => <Pressable accessibilityRole="button" key={conversation.id} onPress={() => void selectConversation(conversation)} style={[styles.row, selectedId === conversation.id && styles.selectedRow]}><View style={styles.rowText}><Text style={styles.rowTitle}>{conversation.title}</Text><Text style={styles.rowDetail}>{conversation.sourceLanguage.toUpperCase()} → {conversation.targetLanguage.toUpperCase()}</Text></View><Text style={styles.date}>{new Date(conversation.updatedAt).toLocaleDateString()}</Text></Pressable>)}</Card>
        {selectedId && messages.length > 0 ? <Card style={styles.previewCard}>{messages.map((message) => <View key={message.id} style={styles.message}><Text style={styles.messageLabel}>Original text</Text><Text style={styles.messageText}>{message.originalText}</Text></View>)}</Card> : null}
      </>}
    </Screen>
  );
}

const styles = StyleSheet.create({
  eyebrow: { color: DESIGN_TOKENS.colors.green, fontSize: 10, fontWeight: "700", letterSpacing: 1.5, textTransform: "uppercase", marginBottom: 10 },
  title: { color: DESIGN_TOKENS.colors.greenDeep, fontFamily: "Georgia", fontSize: 34, lineHeight: 40, letterSpacing: -0.8 },
  description: { color: DESIGN_TOKENS.colors.muted, fontSize: 14, lineHeight: 21, marginTop: 12 },
  listCard: { marginTop: 18 },
  row: { minHeight: 64, flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: 12, borderTopWidth: 1, borderTopColor: "#edf0ed", paddingVertical: 10 },
  selectedRow: { backgroundColor: "#f5f8f4" },
  rowText: { flex: 1 },
  rowTitle: { color: DESIGN_TOKENS.colors.ink, fontSize: 13, fontWeight: "700", marginBottom: 4 },
  rowDetail: { color: DESIGN_TOKENS.colors.softMuted, fontSize: 10 },
  date: { color: DESIGN_TOKENS.colors.green, fontSize: 10, fontWeight: "700" },
  previewCard: { marginTop: 14, gap: 8 },
  message: { padding: 10, borderRadius: 8, backgroundColor: "#f5f8f4" },
  messageLabel: { color: DESIGN_TOKENS.colors.green, fontSize: 10, fontWeight: "700", textTransform: "uppercase", marginBottom: 4 },
  messageText: { color: DESIGN_TOKENS.colors.muted, fontSize: 12, lineHeight: 18 },
});
