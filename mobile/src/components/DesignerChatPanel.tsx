import React, { useState } from "react";
import { Pressable, StyleSheet, Text, TextInput, View } from "react-native";
import {
  CheckCircle2,
  Clock,
  FileEdit,
  MessagesSquare,
  Send,
} from "lucide-react-native";
import type { ChatMessage, ReleasedVersion, ReleaseStatus } from "../models";
import { monoTextStyle } from "../styles/theme";
import { RasoraColors, RasoraRadius } from "../styles/tokens";
import { RasoraCard } from "./RasoraCard";
import { BadgeTone, StatusBadge } from "./StatusBadge";

interface DesignerChatPanelProps {
  releases: ReleasedVersion[];
  activeReleaseId: string;
  onSelectRelease: (id: string) => void;
  messages: ChatMessage[];
  onSendMessage: (text: string) => void;
}

function getReleaseMeta(status: ReleaseStatus): {
  label: string;
  tone: BadgeTone;
  icon: React.ReactNode;
} {
  switch (status) {
    case "accepted":
      return {
        label: "Đã duyệt",
        tone: "success",
        icon: <CheckCircle2 size={12} color={RasoraColors.success} />,
      };
    case "revision_requested":
      return {
        label: "Yêu cầu sửa",
        tone: "warning",
        icon: <FileEdit size={12} color={RasoraColors.warning} />,
      };
    default:
      return {
        label: "Chờ duyệt",
        tone: "aqua",
        icon: <Clock size={12} color={RasoraColors.brandPrimary} />,
      };
  }
}

export function DesignerChatPanel({
  releases,
  activeReleaseId,
  onSelectRelease,
  messages,
  onSendMessage,
}: DesignerChatPanelProps) {
  const [draft, setDraft] = useState("");

  const handleSend = () => {
    const trimmed = draft.trim();
    if (!trimmed) return;
    onSendMessage(trimmed);
    setDraft("");
  };

  return (
    <View style={styles.stack}>
      <RasoraCard padding={14}>
        <Text style={styles.sectionTitle}>Lịch sử phiên bản bàn giao</Text>
        <View style={styles.releaseList}>
          {releases.map((rel) => {
            const active = rel.id === activeReleaseId;
            const meta = getReleaseMeta(rel.status);
            return (
              <Pressable
                key={rel.id}
                onPress={() => onSelectRelease(rel.id)}
                style={[styles.releaseRow, active && styles.releaseRowActive]}
              >
                <View style={styles.releaseCopy}>
                  <Text style={styles.releaseTitle}>
                    Bản {rel.versionTag} · {rel.releasedAt}
                  </Text>
                  <Text numberOfLines={2} style={styles.releaseDesc}>
                    {rel.problemSolvedSummary}
                  </Text>
                </View>
                <StatusBadge
                  label={meta.label}
                  icon={meta.icon}
                  tone={meta.tone}
                  compact
                />
              </Pressable>
            );
          })}
        </View>
      </RasoraCard>

      <RasoraCard padding={14}>
        <View style={styles.chatHeader}>
          <View style={styles.chatTitleRow}>
            <MessagesSquare size={16} color={RasoraColors.brandPrimary} />
            <Text style={styles.sectionTitle}>Trao đổi với Designer</Text>
          </View>
          <Text style={styles.reqId}>REQ-2026-01</Text>
        </View>

        <View style={styles.messagesList}>
          {messages.map((m) => {
            const isCustomer = m.senderRole === "customer";
            return (
              <View
                key={m.id}
                style={[styles.msgGroup, isCustomer ? styles.msgEnd : styles.msgStart]}
              >
                <Text style={styles.msgMeta}>
                  {m.senderName} · {m.createdAt}
                </Text>
                <View
                  style={[
                    styles.bubble,
                    isCustomer ? styles.bubbleCustomer : styles.bubbleDesigner,
                  ]}
                >
                  <Text style={styles.bubbleText}>{m.text}</Text>
                </View>
              </View>
            );
          })}
        </View>

        <View style={styles.inputRow}>
          <TextInput
            value={draft}
            onChangeText={setDraft}
            onSubmitEditing={handleSend}
            placeholder="Nhắn tin cho Designer..."
            placeholderTextColor={RasoraColors.textMuted}
            returnKeyType="send"
            style={styles.chatInput}
          />
          <Pressable onPress={handleSend} style={styles.sendBtn} accessibilityLabel="Gửi tin nhắn">
            <Send size={18} color={RasoraColors.textPrimary} />
          </Pressable>
        </View>
      </RasoraCard>
    </View>
  );
}

const styles = StyleSheet.create({
  stack: {
    gap: 12,
  },
  sectionTitle: {
    fontSize: 13.5,
    fontWeight: "800",
    color: RasoraColors.textPrimary,
    letterSpacing: 0,
  },
  releaseList: {
    marginTop: 10,
    gap: 8,
  },
  releaseRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    backgroundColor: RasoraColors.aqua50,
    borderRadius: RasoraRadius.md,
    borderWidth: 1,
    borderColor: RasoraColors.borderSubtle,
    padding: 12,
  },
  releaseRowActive: {
    backgroundColor: "rgba(221, 242, 243, 0.7)",
    borderColor: RasoraColors.brandPrimary,
    borderWidth: 1.4,
  },
  releaseCopy: {
    flex: 1,
    gap: 3,
  },
  releaseTitle: {
    fontSize: 12.5,
    fontWeight: "800",
    color: RasoraColors.textPrimary,
  },
  releaseDesc: {
    fontSize: 11.5,
    color: RasoraColors.textMuted,
    lineHeight: 16,
  },
  chatHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 10,
  },
  chatTitleRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
  },
  reqId: {
    ...monoTextStyle(10.5, "700", RasoraColors.brandPrimary),
  },
  messagesList: {
    gap: 8,
    marginBottom: 10,
  },
  msgGroup: {
    gap: 3,
  },
  msgStart: {
    alignItems: "flex-start",
  },
  msgEnd: {
    alignItems: "flex-end",
  },
  msgMeta: {
    fontSize: 10.5,
    fontWeight: "700",
    color: RasoraColors.textMuted,
  },
  bubble: {
    maxWidth: "85%",
    borderRadius: 14,
    borderWidth: 1,
    paddingHorizontal: 12,
    paddingVertical: 9,
  },
  bubbleCustomer: {
    backgroundColor: RasoraColors.aqua300,
    borderColor: RasoraColors.aqua400,
  },
  bubbleDesigner: {
    backgroundColor: RasoraColors.aqua50,
    borderColor: RasoraColors.borderSubtle,
  },
  bubbleText: {
    fontSize: 12.5,
    color: RasoraColors.textPrimary,
    lineHeight: 18,
  },
  inputRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  chatInput: {
    flex: 1,
    minHeight: 46,
    backgroundColor: RasoraColors.aqua50,
    borderRadius: RasoraRadius.md,
    borderWidth: 1,
    borderColor: RasoraColors.borderSubtle,
    paddingHorizontal: 14,
    paddingVertical: 10,
    fontSize: 13.5,
    color: RasoraColors.textPrimary,
  },
  sendBtn: {
    width: 50,
    height: 46,
    borderRadius: RasoraRadius.md,
    backgroundColor: RasoraColors.aqua300,
    alignItems: "center",
    justifyContent: "center",
  },
});
