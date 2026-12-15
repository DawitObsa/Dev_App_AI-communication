"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { LANGUAGE_OPTIONS, NAVIGATION_LABELS, type CapabilitySummary } from "@uac/contracts";
import { DESIGN_TOKENS } from "@uac/design-tokens";
import { getCapabilitySummaries } from "@uac/language-registry";
import { ActionButton, Dialog, ScreenState, SurfaceCard } from "./components/primitives";
import { createConversation, createMessage, currentUser, getConversation, listConversations, translateText, type Conversation, type Message, type PublicUser } from "./lib/api-client";

type NavItem = {
  label: string;
  icon: string;
  status?: string;
};

const navItems: NavItem[] = [
  { label: NAVIGATION_LABELS.conversation, icon: "↗" },
  { label: NAVIGATION_LABELS.calls, icon: "◌", status: "Soon" },
  { label: NAVIGATION_LABELS.groups, icon: "◎", status: "Soon" },
  { label: NAVIGATION_LABELS.camera, icon: "▣", status: "Soon" },
  { label: NAVIGATION_LABELS.learning, icon: "◇", status: "Soon" },
  { label: NAVIGATION_LABELS.vocabulary, icon: "✦", status: "Soon" },
];

const capabilities: CapabilitySummary[] = [
  ...getCapabilitySummaries("ar", "om").filter((capability) => ["text-translation", "speech-recognition", "offline-translation", "in-app-calls"].includes(capability.id)),
];

const arabic = LANGUAGE_OPTIONS.find((language) => language.code === "ar");
const oromo = LANGUAGE_OPTIONS.find((language) => language.code === "om");

type ConversationPanel = "workspace" | "history" | "settings";

export default function HomePage() {
  const router = useRouter();
  const [activeItem, setActiveItem] = useState("Conversation");
  const [conversationPanel, setConversationPanel] = useState<ConversationPanel>("workspace");
  const [notice, setNotice] = useState<string | null>(null);
  const [languageDialogOpen, setLanguageDialogOpen] = useState(false);
  const [showCaptions, setShowCaptions] = useState(true);
  const [saveHistory, setSaveHistory] = useState(false);
  const [repairPrompts, setRepairPrompts] = useState(true);
  const [user, setUser] = useState<PublicUser | null>(null);
  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [selectedConversation, setSelectedConversation] = useState<Conversation | null>(null);
  const [messages, setMessages] = useState<Message[]>([]);
  const [messageText, setMessageText] = useState("");
  const [historyLoading, setHistoryLoading] = useState(true);
  const [savingMessage, setSavingMessage] = useState(false);

  const showNotice = (message: string) => {
    setNotice(message);
    window.setTimeout(() => setNotice(null), 4200);
  };

  const refreshHistory = async () => {
    setHistoryLoading(true);
    try {
      const response = await listConversations();
      setConversations(response.conversations);
    } catch {
      setConversations([]);
    } finally {
      setHistoryLoading(false);
    }
  };

  useEffect(() => {
    void currentUser().then(async (response) => {
      setUser(response.user);
      await refreshHistory();
    }).catch(() => {
      setUser(null);
      setHistoryLoading(false);
    });
  }, []);

  const openSavedConversation = async (conversation: Conversation) => {
    setSelectedConversation(conversation);
    try {
      const response = await getConversation(conversation.id);
      setMessages(response.messages);
    } catch {
      showNotice("That conversation could not be loaded.");
    }
  };

  const saveMessage = async (withTranslation = false) => {
    if (!user) {
      router.push("/auth");
      return;
    }
    const originalText = messageText.trim();
    if (!originalText) {
      showNotice("Write a message before saving it.");
      return;
    }
    setSavingMessage(true);
    try {
      const conversation = selectedConversation ?? (await createConversation({ sourceLanguage: "ar", targetLanguage: "om" })).conversation;
      if (!selectedConversation) {
        setSelectedConversation(conversation);
        setConversations((current) => [conversation, ...current]);
      }
      const translation = withTranslation ? await translateText({ sourceLanguage: "ar", targetLanguage: "om", text: originalText }) : null;
      const response = await createMessage(conversation.id, { sourceLanguage: "ar", targetLanguage: "om", originalText, ...(translation ? { translatedText: translation.translation.text } : {}) });
      setMessages((current) => [...current, response.message]);
      setMessageText("");
      await refreshHistory();
      showNotice(withTranslation ? "Translated conversation saved securely." : "Original message saved securely.");
    } catch (error) {
      showNotice(error instanceof Error ? error.message : "Unable to save this conversation.");
    } finally {
      setSavingMessage(false);
    }
  };

  const activeLabel = activeItem === NAVIGATION_LABELS.conversation ? "Conversation" : activeItem;

  const openConversationPanel = (panel: ConversationPanel) => {
    setActiveItem(NAVIGATION_LABELS.conversation);
    setConversationPanel(panel);
  };

  return (
    <main className="app-shell">
      <aside className="sidebar" aria-label="Primary navigation">
        <div className="brand-lockup">
          <div className="brand-mark" style={{ backgroundColor: DESIGN_TOKENS.colors.greenDeep }} aria-hidden="true">
            U
          </div>
          <div>
            <p className="brand-name">Universal</p>
            <p className="brand-caption">meaning, connected</p>
          </div>
        </div>

        <div className="workspace-label">Workspace</div>
        <nav className="nav-list">
          {navItems.map((item) => (
            <button
              className={`nav-item ${activeItem === item.label ? "active" : ""}`}
              key={item.label}
              onClick={() => {
                setActiveItem(item.label);
                setConversationPanel("workspace");
                if (item.status) showNotice(`${item.label} is part of a later milestone.`);
              }}
              type="button"
            >
              <span className="nav-icon" aria-hidden="true">
                {item.icon}
              </span>
              <span>{item.label}</span>
              {item.status ? <span className="nav-status">{item.status}</span> : null}
            </button>
          ))}
        </nav>

        <div className="sidebar-spacer" />
        <button
          className="nav-item settings-item"
          onClick={() => { setActiveItem(NAVIGATION_LABELS.settings); setConversationPanel("settings"); }}
          type="button"
        >
          <span className="nav-icon" aria-hidden="true">
            ⚙
          </span>
          <span>Settings</span>
        </button>
        <div className="privacy-note">
          <span className="privacy-dot" aria-hidden="true" />
          <span>Privacy-first by design</span>
        </div>
      </aside>

      <section className="content-area">
        <header className="topbar">
          <div className="breadcrumb">
            <span>Workspace</span>
            <span className="breadcrumb-slash">/</span>
            <strong>{activeLabel}</strong>
          </div>
          <div className="topbar-actions">
            <span className="foundation-badge">M1 foundation</span>
            <button
              className="avatar-button"
              onClick={() => router.push("/auth")}
              type="button"
              aria-label="Open account menu"
            >
              D
            </button>
          </div>
        </header>

        <div className="content-scroll">
          <section className="hero-section" aria-labelledby="page-title">
            <div className="eyebrow"><span className="eyebrow-line" /> Your communication space</div>
            <h1 id="page-title">Talk with meaning.</h1>
            <p className="hero-copy">
              A calmer way to understand one another across languages, starting with Arabic and Afaan Oromoo.
            </p>
            <button className="primary-button" onClick={() => { openConversationPanel("workspace"); if (!user) router.push("/auth"); }} type="button">
              <span>Start a conversation</span>
              <span className="button-arrow" aria-hidden="true">↗</span>
            </button>
            <div className="view-switcher" role="tablist" aria-label="Conversation views">
              <button className={conversationPanel === "workspace" && activeItem === NAVIGATION_LABELS.conversation ? "view-tab active" : "view-tab"} onClick={() => openConversationPanel("workspace")} role="tab" aria-selected={conversationPanel === "workspace" && activeItem === NAVIGATION_LABELS.conversation} type="button">Workspace</button>
              <button className={conversationPanel === "history" && activeItem === NAVIGATION_LABELS.conversation ? "view-tab active" : "view-tab"} onClick={() => openConversationPanel("history")} role="tab" aria-selected={conversationPanel === "history" && activeItem === NAVIGATION_LABELS.conversation} type="button">History</button>
              <button className={conversationPanel === "settings" && activeItem === NAVIGATION_LABELS.conversation ? "view-tab active" : "view-tab"} onClick={() => openConversationPanel("settings")} role="tab" aria-selected={conversationPanel === "settings" && activeItem === NAVIGATION_LABELS.conversation} type="button">Translation settings</button>
            </div>
          </section>

          {activeItem === NAVIGATION_LABELS.conversation && conversationPanel === "workspace" ? <>
          <section className="language-panel" aria-label="Language pair">
            <div className="language-panel-heading">
              <div>
                <p className="section-kicker">Flagship language experience</p>
                <h2>Choose the meaning you want to carry</h2>
              </div>
              <span className="status-pill"><span className="status-dot" /> UI ready</span>
            </div>
            <div className="language-pair">
              <button className="language-card" onClick={() => setLanguageDialogOpen(true)} type="button">
                <span className="language-code">AR</span>
                <span><strong>{arabic?.name}</strong><small>{arabic?.nativeName} · RTL ready</small></span>
                <span className="chevron" aria-hidden="true">⌄</span>
              </button>
              <div className="swap-button" aria-hidden="true">↔</div>
              <button className="language-card" onClick={() => setLanguageDialogOpen(true)} type="button">
                <span className="language-code oromo">OM</span>
                <span><strong>{oromo?.name}</strong><small>Flagship direction</small></span>
                <span className="chevron" aria-hidden="true">⌄</span>
              </button>
            </div>
            <p className="capability-disclaimer">Language presence does not imply that AI capabilities are connected or available.</p>
          </section>

          <section className="workspace-grid" aria-label="Conversation tools">
            <div className="conversation-card card-surface">
              <div className="card-heading">
                <div>
                  <p className="section-kicker">New conversation</p>
                  <h2>Make space for both voices.</h2>
                </div>
                <span className="card-symbol" aria-hidden="true">◒</span>
              </div>
              <div className="conversation-empty-state">
                <div className="voice-orbit" aria-hidden="true"><span>◉</span></div>
                <h3>{user ? "Save a conversation" : "Sign in to save conversations"}</h3>
                <p>{user ? "You can save original text now. Translation, speech recognition, and confidence remain unavailable until a verified provider is connected." : "Your conversations are private and owner-scoped. Sign in before saving history."}</p>
                {user ? <>
                  <textarea className="conversation-input" aria-label="Message to save" value={messageText} onChange={(event) => setMessageText(event.target.value)} placeholder="Type a message to save securely…" rows={3} />
                  <div className="conversation-actions">
                    <button className="secondary-button" disabled={savingMessage} onClick={() => void saveMessage(false)} type="button">
                      <span aria-hidden="true">↗</span> {savingMessage ? "Saving…" : "Save original"}
                    </button>
                    <button className="text-button" disabled={savingMessage} onClick={() => void saveMessage(true)} type="button">Translate & save <span aria-hidden="true">→</span></button>
                  </div>
                  {messages.length > 0 ? <div className="saved-message-list" aria-label="Saved messages">{messages.map((message) => <p key={message.id}><strong>You</strong>{message.originalText}{message.translatedText ? <><strong>Translation</strong>{message.translatedText}</> : null}</p>)}</div> : null}
                </> : <button className="secondary-button" onClick={() => router.push("/auth")} type="button">Sign in to continue</button>}
                {user ? <div className="conversation-actions">
                  <button className="text-button" onClick={() => showNotice("Push-to-talk is reserved for M5, after a verified speech provider is connected.")} type="button">
                    <span aria-hidden="true">◉</span> Push to talk
                  </button>
                  <button className="text-button" onClick={() => showNotice("Conversation mode is reserved for M5.")} type="button">Conversation mode <span aria-hidden="true">→</span></button>
                </div> : null}
              </div>
            </div>

            <div className="side-stack">
              <div className="capability-card card-surface">
                <div className="card-heading compact">
                  <div>
                    <p className="section-kicker">Capability truth</p>
                    <h2>What is available now</h2>
                  </div>
                  <span className="info-mark" title="Capabilities are reported from a future shared registry">i</span>
                </div>
                <div className="capability-list">
                  {capabilities.map((capability) => (
                    <div className="capability-row" key={capability.label}>
                      <span className={`capability-indicator ${capability.status === "planned" ? "planned" : "muted"}`} aria-hidden="true" />
                      <span className="capability-label">{capability.label}</span>
                      <span className="capability-detail">{capability.detail}</span>
                    </div>
                  ))}
                </div>
              </div>

              <div className="principle-card">
                <div className="principle-icon" aria-hidden="true">✦</div>
                <div>
                  <p className="section-kicker">A product principle</p>
                  <p className="principle-copy">When meaning is uncertain, Universal should ask — never invent.</p>
                </div>
              </div>
            </div>
          </section>
          </> : null}

          {activeItem === NAVIGATION_LABELS.conversation && conversationPanel === "history" ? (
            <section className="panel-grid" aria-labelledby="history-title">
              <SurfaceCard className="wide-panel">
                <div className="card-heading">
                  <div><p className="section-kicker">Conversation history</p><h2 id="history-title">Your words stay yours.</h2></div>
                  <span className="card-symbol" aria-hidden="true">↺</span>
                </div>
                <div className="panel-toolbar"><label className="search-field"><span aria-hidden="true">⌕</span><input aria-label="Search conversation history" placeholder="Search saved conversations" /></label><button className="filter-button" type="button" onClick={() => showNotice("History filters will use local conversation metadata.")}>Filter</button></div>
                {!user ? <ScreenState icon="◌" title="Sign in to view history" description="Saved conversations are only available to the authenticated account that owns them." action={<ActionButton onClick={() => router.push("/auth")}>Sign in</ActionButton>} /> : historyLoading ? <ScreenState icon="…" title="Loading your history" description="Retrieving owner-scoped conversations from the local API." /> : conversations.length === 0 ? <ScreenState icon="↺" title="No saved conversations" description="History will appear here only after you choose to save a conversation. Raw audio is not retained by default." action={<ActionButton onClick={() => openConversationPanel("workspace")}>Start a conversation</ActionButton>} /> : <div className="conversation-history-list">{conversations.map((conversation) => <button className="history-row" key={conversation.id} type="button" onClick={() => void openSavedConversation(conversation)}><span><strong>{conversation.title}</strong><small>{conversation.sourceLanguage.toUpperCase()} → {conversation.targetLanguage.toUpperCase()}</small></span><span className="setting-value">{new Date(conversation.updatedAt).toLocaleDateString()}</span></button>)}</div>}
                {selectedConversation && messages.length > 0 ? <div className="saved-message-list history-preview" aria-label="Selected conversation messages">{messages.map((message) => <p key={message.id}><strong>You</strong>{message.originalText}</p>)}</div> : null}
              </SurfaceCard>
            </section>
          ) : null}

          {activeItem === NAVIGATION_LABELS.conversation && conversationPanel === "settings" ? (
            <section className="panel-grid" aria-labelledby="translation-settings-title">
              <SurfaceCard className="wide-panel">
                <div className="card-heading"><div><p className="section-kicker">Translation settings</p><h2 id="translation-settings-title">Make the assistant yours.</h2></div><span className="card-symbol" aria-hidden="true">⚙</span></div>
                <p className="panel-intro">These controls are UI foundations. They do not change provider behavior until the orchestration layer is implemented.</p>
                <div className="settings-list">
                  <label className="setting-row"><span><strong>Show original captions</strong><small>Keep source speech visible beside translations.</small></span><input type="checkbox" checked={showCaptions} onChange={(event) => setShowCaptions(event.target.checked)} /></label>
                  <label className="setting-row"><span><strong>Ask before saving history</strong><small>Require a choice before a conversation is stored.</small></span><input type="checkbox" checked={saveHistory} onChange={(event) => setSaveHistory(event.target.checked)} /></label>
                  <label className="setting-row"><span><strong>Use context repair prompts</strong><small>Flag ambiguity instead of guessing.</small></span><input type="checkbox" checked={repairPrompts} onChange={(event) => setRepairPrompts(event.target.checked)} /></label>
                </div>
                <div className="settings-note"><span className="principle-icon" aria-hidden="true">✦</span><span>{user ? "Saved conversations are protected by your authenticated session. Raw audio is not retained by default." : "Sign in to save conversations to your private account."}</span></div>
              </SurfaceCard>
            </section>
          ) : null}

          {activeItem !== NAVIGATION_LABELS.conversation && activeItem !== NAVIGATION_LABELS.settings ? (
            <section className="panel-grid" aria-labelledby="unavailable-title">
              <SurfaceCard className="wide-panel">
                <div className="card-heading"><div><p className="section-kicker">{activeItem}</p><h2 id="unavailable-title">This space is being prepared.</h2></div><span className="card-symbol" aria-hidden="true">◇</span></div>
                <ScreenState icon="◌" title={`${activeItem} is not connected`} description="This screen is part of the approved product requirements, but its real capability belongs to a later milestone." tone="planned" action={<ActionButton onClick={() => openConversationPanel("workspace")}>Return to conversation</ActionButton>} />
              </SurfaceCard>
            </section>
          ) : null}

          {activeItem === NAVIGATION_LABELS.settings ? (
            <section className="panel-grid" aria-labelledby="settings-title">
              <SurfaceCard className="wide-panel">
                <div className="card-heading"><div><p className="section-kicker">Privacy and accessibility</p><h2 id="settings-title">Settings foundation</h2></div><span className="card-symbol" aria-hidden="true">⚙</span></div>
                <p className="panel-intro">Account, consent, language memory, and export controls will be added with the secure backend foundation in M3.</p>
                <div className="settings-list"><div className="setting-row disabled"><span><strong>Arabic RTL layout</strong><small>Ready in this UI foundation.</small></span><span className="setting-value">Ready</span></div><div className="setting-row disabled"><span><strong>Data retention</strong><small>User-controlled retention policies.</small></span><span className="setting-value">M3</span></div><div className="setting-row disabled"><span><strong>Export and deletion</strong><small>Authenticated privacy actions.</small></span><span className="setting-value">M3</span></div></div>
              </SurfaceCard>
            </section>
          ) : null}

          <footer className="page-footer">
            <span>Built for clarity across cultures.</span>
            <span>AI providers are not connected in this foundation build.</span>
          </footer>
        </div>
      </section>

      {notice ? (
        <div className="toast" role="status">
          <span className="toast-mark" aria-hidden="true">i</span>
          {notice}
        </div>
      ) : null}
      <Dialog open={languageDialogOpen} title="Choose languages" description="The language registry will report exact AI capabilities in M2." onClose={() => setLanguageDialogOpen(false)}>
        <div className="dialog-options">
          {LANGUAGE_OPTIONS.map((language) => <button className="dialog-option" key={language.code} onClick={() => { setLanguageDialogOpen(false); showNotice(`${language.name} selected for UI preview.`); }} type="button"><span className="language-code">{language.code.toUpperCase()}</span><span><strong>{language.name}</strong><small>{language.nativeName} · {language.direction === "rtl" ? "RTL" : "LTR"}</small></span><span className="chevron" aria-hidden="true">›</span></button>)}
        </div>
      </Dialog>
    </main>
  );
}
