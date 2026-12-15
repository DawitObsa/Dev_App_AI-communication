import { router } from "expo-router";
import { useEffect, useState } from "react";
import { Pressable, StyleSheet, Text, TextInput, View } from "react-native";
import { DESIGN_TOKENS } from "@uac/design-tokens";
import { createConversation, createMessage, getConversation, listConversations, signedInUser, translateText, type Conversation, type Message, type MobileUser } from "../../src/api-client";
import { Card, Screen, ScreenState, SectionLabel } from "../../src/ui";

export default function ConversationScreen() {
  const [user, setUser] = useState<MobileUser | null>(null);
  const [conversation, setConversation] = useState<Conversation | null>(null);
  const [messages, setMessages] = useState<Message[]>([]);
  const [messageText, setMessageText] = useState("");
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function loadSavedConversation() {
    setLoading(true);
    try {
      const currentUser = await signedInUser();
      setUser(currentUser);
      if (!currentUser) return;
      const conversations = await listConversations();
      if (conversations[0]) {
        const saved = await getConversation(conversations[0].id);
        setConversation(saved.conversation);
        setMessages(saved.messages);
      }
    } catch (loadError) {
      setError(loadError instanceof Error ? loadError.message : "Unable to load your conversation.");
    } finally {
      setLoading(false);
    }
  }

  async function saveMessage(withTranslation = false) {
    if (!user) {
      router.push("/auth" as never);
      return;
    }
    const originalText = messageText.trim();
    if (!originalText) {
      setError("Write a message before saving it.");
      return;
    }
    setBusy(true); setError(null);
    try {
      const activeConversation = conversation ?? await createConversation({ sourceLanguage: "ar", targetLanguage: "om" });
      const translation = withTranslation ? await translateText({ sourceLanguage: "ar", targetLanguage: "om", text: originalText }) : null;
      const message = await createMessage(activeConversation.id, { sourceLanguage: "ar", targetLanguage: "om", originalText, ...(translation ? { translatedText: translation.text } : {}) });
      setConversation(activeConversation);
      setMessages((current) => [...current, message]);
      setMessageText("");
    } catch (saveError) {
      setError(saveError instanceof Error ? saveError.message : "Unable to save your message.");
    } finally {
      setBusy(false);
    }
  }

  // The API request is an external synchronization for this screen's session state.
  // eslint-disable-next-line react-hooks/set-state-in-effect
  useEffect(() => { void loadSavedConversation(); }, []);

  return (
    <Screen>
      <Text style={styles.eyebrow}>Voice conversation</Text>
      <Text style={styles.title}>Make space for both voices.</Text>
      <Text style={styles.description}>Save original text to your authenticated account while speech and translation providers remain unconnected.</Text>
      <Card style={styles.pairCard}>
        <SectionLabel>Language direction</SectionLabel>
        <View style={styles.pairRow}><Text style={styles.pairText}>العربية</Text><Text style={styles.arrow}>↔</Text><Text style={styles.pairText}>Afaan Oromoo</Text></View>
        <Text style={styles.pairHint}>Original audio is not stored by default. Translated captions will be added after a verified provider milestone.</Text>
      </Card>
      {loading ? <ScreenState icon="…" title="Loading your workspace" description="Checking your authenticated session and saved conversations." /> : !user ? <ScreenState icon="◌" title="Sign in to save conversations" description="Your history is private and only available to the authenticated account that owns it." status="unavailable" action={{ label: "Open sign in", onPress: () => router.push("/auth" as never) }} /> : <Card style={styles.editorCard}>
        <SectionLabel>{conversation ? conversation.title : "New conversation"}</SectionLabel>
        <TextInput accessibilityLabel="Message to save" multiline value={messageText} onChangeText={setMessageText} placeholder="Type a message to save securely…" placeholderTextColor={DESIGN_TOKENS.colors.softMuted} style={styles.input} />
        <View style={styles.buttonRow}><Pressable accessibilityRole="button" disabled={busy} onPress={() => void saveMessage(false)} style={({ pressed }) => [styles.saveButton, pressed && styles.pressed, busy && styles.disabled]}><Text style={styles.saveButtonText}>{busy ? "Saving…" : "Save original"}</Text></Pressable><Pressable accessibilityRole="button" disabled={busy} onPress={() => void saveMessage(true)} style={({ pressed }) => [styles.translateButton, pressed && styles.pressed, busy && styles.disabled]}><Text style={styles.translateButtonText}>Translate & save</Text></Pressable></View>
        {error ? <Text accessibilityRole="alert" style={styles.error}>{error}</Text> : null}
        {messages.length > 0 ? <View style={styles.messageList}>{messages.map((message) => <View key={message.id} style={styles.message}><Text style={styles.messageLabel}>Original text</Text><Text style={styles.messageText}>{message.originalText}</Text>{message.translatedText ? <><Text style={styles.messageLabel}>Translation</Text><Text style={styles.messageText}>{message.translatedText}</Text></> : null}</View>)}</View> : <Text style={styles.empty}>No messages saved in this conversation yet.</Text>}
      </Card>}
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
  editorCard: { marginTop: 14 },
  input: { minHeight: 96, borderWidth: 1, borderColor: DESIGN_TOKENS.colors.line, borderRadius: 8, padding: 12, color: DESIGN_TOKENS.colors.ink, backgroundColor: "#fbfcfa", fontSize: 14, textAlignVertical: "top" },
  buttonRow: { gap: 8, marginTop: 12 },
  saveButton: { minHeight: 46, borderRadius: 8, backgroundColor: DESIGN_TOKENS.colors.greenDeep, alignItems: "center", justifyContent: "center" },
  saveButtonText: { color: "#fff", fontSize: 13, fontWeight: "700" },
  translateButton: { minHeight: 44, borderRadius: 8, borderWidth: 1, borderColor: "#dce8df", backgroundColor: "#f9fcf9", alignItems: "center", justifyContent: "center" },
  translateButtonText: { color: DESIGN_TOKENS.colors.green, fontSize: 13, fontWeight: "700" },
  pressed: { opacity: .72 }, disabled: { opacity: .55 },
  error: { marginTop: 10, padding: 10, borderRadius: 8, color: "#8b5f4f", backgroundColor: "#fff5f0", fontSize: 12, lineHeight: 18 },
  empty: { color: DESIGN_TOKENS.colors.softMuted, fontSize: 12, lineHeight: 18, marginTop: 14 },
  messageList: { gap: 8, marginTop: 16 },
  message: { padding: 11, borderRadius: 8, backgroundColor: "#f5f8f4" },
  messageLabel: { color: DESIGN_TOKENS.colors.green, fontSize: 10, fontWeight: "700", textTransform: "uppercase", marginBottom: 4 },
  messageText: { color: DESIGN_TOKENS.colors.muted, fontSize: 12, lineHeight: 18 },
  noteCard: { marginTop: 14, backgroundColor: "#f2effb", borderColor: "#e2def8" },
  noteTitle: { color: "#716da8", fontSize: 12, fontWeight: "700", marginBottom: 7 },
  noteText: { color: "#5b587d", fontFamily: "Georgia", fontSize: 15, lineHeight: 21 },
});
