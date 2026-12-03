import React, { useEffect, useRef, useState } from 'react';
import { ActivityIndicator, Modal, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';

import { useBreakpoint } from '../../hooks/useBreakpoint';
import { api } from '../../lib/api';
import { timeAgo } from '../../lib/format';
import { COLORS, RADII, SHADOWS, SPACING, TYPOGRAPHY, withFont } from '../../theme/tokens';
import type { StaffRole } from '../../types/auth';
import type { CaseMessage, CaseThread, MessageChannel } from '../../types/domain';
import { EmptyState } from './EmptyState';

interface CaseMessagingDrawerProps {
  visible: boolean;
  applicationId: string;
  referenceNo: string;
  role: StaffRole;
  allowedChannels?: MessageChannel[];
  initialChannel?: MessageChannel;
  onClose: () => void;
}

const CHANNEL_LABEL: Record<MessageChannel, string> = {
  RESIDENT_BRGY: 'Resident ↔ Barangay',
  BRGY_LGU: 'Barangay ↔ LGU',
};

const TEMPLATES: Record<MessageChannel, Record<'en' | 'tl' | 'hil', string>> = {
  RESIDENT_BRGY: {
    en: 'Please upload a clearer photo of your document so we can continue reviewing your application.',
    tl: 'Paki-upload po ang mas malinaw na larawan ng inyong dokumento upang maipagpatuloy ang pagsusuri ng inyong aplikasyon.',
    hil: 'Palihog i-upload ang mas klaro nga larawan sang inyo dokumento agod makapadayon kami sa pagrepaso sang inyo aplikasyon.',
  },
  BRGY_LGU: {
    en: 'Escalating this case for LGU adjudication. Kindly review the flagged document discrepancy.',
    tl: 'Ini-escalate po namin ang kasong ito para sa adjudication ng LGU. Paki-review po ang nakitang diperensya sa dokumento.',
    hil: 'Ginapa-escalate namon ini nga kaso para sa adjudication sang LGU. Palihog repaso ang nakita nga diperensya sa dokumento.',
  },
};

const LANGUAGES: { key: 'en' | 'tl' | 'hil'; label: string }[] = [
  { key: 'en', label: 'EN' },
  { key: 'tl', label: 'TL' },
  { key: 'hil', label: 'HIL' },
];

export function CaseMessagingDrawer({
  visible,
  applicationId,
  referenceNo,
  role,
  allowedChannels,
  initialChannel,
  onClose,
}: CaseMessagingDrawerProps) {
  const { isMobile } = useBreakpoint();
  const channels: MessageChannel[] = allowedChannels?.length
    ? allowedChannels
    : role === 'BARANGAY'
      ? ['RESIDENT_BRGY', 'BRGY_LGU']
      : ['BRGY_LGU'];
  const [active, setActive] = useState<MessageChannel>(channels[0]);
  const [threads, setThreads] = useState<Record<string, CaseThread>>({});
  const [loading, setLoading] = useState(false);
  const [sending, setSending] = useState(false);
  const [body, setBody] = useState('');
  const [language, setLanguage] = useState<'en' | 'tl' | 'hil'>('en');
  const scrollRef = useRef<any>(null);

  useEffect(() => {
    if (!visible) return;
    setActive(initialChannel && channels.includes(initialChannel) ? initialChannel : channels[0]);
    setBody('');
    setLoading(true);
    api
      .threads(applicationId)
      .then((result) => setThreads(result.threads))
      .catch(() => setThreads({}))
      .finally(() => setLoading(false));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [visible, applicationId]);

  const messages: CaseMessage[] = threads[active]?.messages ?? [];

  const send = async () => {
    const text = body.trim();
    if (!text || sending) return;
    setSending(true);
    try {
      const { message } = await api.sendMessage(applicationId, active, text, language);
      setThreads((prev) => {
        const thread = prev[active] ?? { id: `${applicationId}-${active}`, channel: active, messages: [] };
        return { ...prev, [active]: { ...thread, messages: [...thread.messages, message] } };
      });
      setBody('');
      setTimeout(() => scrollRef.current?.scrollToEnd({ animated: true }), 60);
    } catch {
      /* handled by caller feedback through retry */
    } finally {
      setSending(false);
    }
  };

  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
      <View style={styles.root}>
        <Pressable style={StyleSheet.absoluteFill} onPress={onClose} />
        <View style={[styles.panel, isMobile ? styles.panelMobile : styles.panelDesktop]}>
          <View style={styles.header}>
            <View style={styles.headerIcon}>
              <Ionicons name="chatbubbles-outline" size={19} color={COLORS.primary} />
            </View>
            <View style={{ flex: 1, minWidth: 0 }}>
              <Text style={styles.title}>Case messages</Text>
              <Text style={styles.subtitle}>{referenceNo}</Text>
            </View>
            <Pressable onPress={onClose} style={styles.close} accessibilityLabel="Close messages">
              <Ionicons name="close" size={20} color={COLORS.textSecondary} />
            </Pressable>
          </View>

          <View style={styles.tabs}>
            {channels.map((channel) => {
              const activeTab = channel === active;
              const count = threads[channel]?.messages.length ?? 0;
              return (
                <Pressable
                  key={channel}
                  onPress={() => setActive(channel)}
                  style={[styles.tab, activeTab && styles.tabActive]}
                >
                  <Text style={[styles.tabLabel, activeTab && styles.tabLabelActive]} numberOfLines={1}>
                    {CHANNEL_LABEL[channel]}
                  </Text>
                  <View style={[styles.tabCount, activeTab && styles.tabCountActive]}>
                    <Text style={[styles.tabCountText, activeTab && styles.tabCountTextActive]}>{count}</Text>
                  </View>
                </Pressable>
              );
            })}
          </View>

          {role === 'LGU' ? (
            <View style={styles.banner}>
              <Ionicons name="lock-closed-outline" size={14} color={COLORS.goldDark} />
              <Text style={styles.bannerText}>
                Direct resident messaging is restricted to Barangay personnel.
              </Text>
            </View>
          ) : null}

          <ScrollView
            ref={scrollRef}
            style={{ flex: 1 }}
            contentContainerStyle={styles.messages}
            onContentSizeChange={() => scrollRef.current?.scrollToEnd({ animated: false })}
            showsVerticalScrollIndicator={false}
          >
            {loading ? (
              <ActivityIndicator color={COLORS.primary} style={{ marginTop: SPACING.xl }} />
            ) : messages.length ? (
              messages.map((message) => <Bubble key={message.id} message={message} own={message.sender_role === role} />)
            ) : (
              <EmptyState
                compact
                icon="chatbubble-ellipses-outline"
                title="No messages yet"
                message={`Start the ${CHANNEL_LABEL[active]} conversation with a quick template below.`}
              />
            )}
          </ScrollView>

          <View style={styles.composer}>
            <View style={styles.quickRow}>
              <View style={styles.languageRow}>
                {LANGUAGES.map((item) => (
                  <Pressable
                    key={item.key}
                    onPress={() => setLanguage(item.key)}
                    style={[styles.langChip, language === item.key && styles.langChipActive]}
                  >
                    <Text style={[styles.langText, language === item.key && styles.langTextActive]}>{item.label}</Text>
                  </Pressable>
                ))}
              </View>
              <Pressable
                onPress={() => setBody(TEMPLATES[active][language])}
                style={styles.templateChip}
              >
                <Ionicons name="flash-outline" size={13} color={COLORS.primary} />
                <Text style={styles.templateText}>Insert template</Text>
              </Pressable>
            </View>
            <View style={styles.inputRow}>
              <TextInput
                value={body}
                onChangeText={setBody}
                placeholder="Write a message…"
                placeholderTextColor={COLORS.textMuted}
                multiline
                style={styles.input}
              />
              <Pressable
                onPress={send}
                disabled={!body.trim() || sending}
                style={[styles.send, (!body.trim() || sending) && { opacity: 0.45 }]}
                accessibilityLabel="Send message"
              >
                {sending ? (
                  <ActivityIndicator size="small" color={COLORS.white} />
                ) : (
                  <Ionicons name="send" size={17} color={COLORS.white} />
                )}
              </Pressable>
            </View>
          </View>
        </View>
      </View>
    </Modal>
  );
}

function Bubble({ message, own }: { message: CaseMessage; own: boolean }) {
  return (
    <View style={[styles.bubbleWrap, own ? styles.bubbleWrapOwn : null]}>
      <View style={styles.bubbleMeta}>
        <Text style={styles.sender}>{message.sender_name}</Text>
        <Text style={styles.senderRole}>{message.sender_role}</Text>
        <Text style={styles.time}>{timeAgo(message.created_at)}</Text>
      </View>
      <View style={[styles.bubble, own ? styles.bubbleOwn : styles.bubbleOther]}>
        <Text style={[styles.bubbleText, own && { color: COLORS.white }]}>{message.body}</Text>
      </View>
      {message.language !== 'en' ? (
        <Text style={[styles.langTag, own && { textAlign: 'right' }]}>{message.language.toUpperCase()}</Text>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    flexDirection: 'row',
    justifyContent: 'flex-end',
    backgroundColor: COLORS.backdrop,
  },
  panel: {
    backgroundColor: COLORS.surface,
    ...SHADOWS.drawer,
  },
  panelDesktop: {
    width: SPACING.cardPad + 400,
    maxWidth: 440,
    height: '100%',
    borderLeftWidth: 1,
    borderLeftColor: COLORS.border,
  },
  panelMobile: {
    width: '100%',
    height: '92%',
    alignSelf: 'flex-end',
    borderTopLeftRadius: RADII.hero,
    borderTopRightRadius: RADII.hero,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.md,
    paddingHorizontal: SPACING.cardPad,
    paddingVertical: SPACING.base,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
  },
  headerIcon: {
    width: 38,
    height: 38,
    borderRadius: RADII.md,
    backgroundColor: COLORS.primaryLight,
    alignItems: 'center',
    justifyContent: 'center',
  },
  title: {
    ...withFont({ fontSize: 15, fontWeight: '800', lineHeight: 20 }),
    color: COLORS.textPrimary,
  },
  subtitle: {
    ...withFont({ fontSize: 11.5, fontWeight: '600', lineHeight: 15 }),
    color: COLORS.textMuted,
  },
  close: {
    width: 36,
    height: 36,
    borderRadius: RADII.pill,
    backgroundColor: '#f1f5f9',
    alignItems: 'center',
    justifyContent: 'center',
  },
  tabs: {
    flexDirection: 'row',
    gap: 4,
    margin: SPACING.md,
    padding: 4,
    borderRadius: RADII.md,
    backgroundColor: '#f1f5f9',
  },
  tab: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 5,
    minHeight: 40,
    paddingHorizontal: 6,
    borderRadius: RADII.sm,
  },
  tabActive: {
    backgroundColor: COLORS.surface,
    ...SHADOWS.card,
  },
  tabLabel: {
    ...withFont({ fontSize: 11, fontWeight: '600', lineHeight: 15 }),
    color: COLORS.textMuted,
    flexShrink: 1,
  },
  tabLabelActive: {
    color: COLORS.primary,
    fontWeight: '800',
  },
  tabCount: {
    minWidth: 18,
    height: 18,
    borderRadius: 9,
    backgroundColor: '#e6ebf4',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 4,
  },
  tabCountActive: {
    backgroundColor: COLORS.primaryLight,
  },
  tabCountText: {
    ...withFont({ fontSize: 9.5, fontWeight: '700', lineHeight: 12 }),
    color: COLORS.textSecondary,
  },
  tabCountTextActive: {
    color: COLORS.primary,
  },
  banner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
    marginHorizontal: SPACING.md,
    marginBottom: SPACING.sm,
    paddingHorizontal: SPACING.md,
    paddingVertical: 9,
    borderRadius: RADII.sm,
    backgroundColor: COLORS.goldLight,
  },
  bannerText: {
    ...withFont({ fontSize: 11, fontWeight: '600', lineHeight: 15 }),
    color: COLORS.goldDark,
    flex: 1,
  },
  messages: {
    padding: SPACING.base,
    gap: SPACING.base,
    flexGrow: 1,
  },
  bubbleWrap: {
    maxWidth: '88%',
    gap: 4,
  },
  bubbleWrapOwn: {
    alignSelf: 'flex-end',
    alignItems: 'flex-end',
  },
  bubbleMeta: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  sender: {
    ...withFont({ fontSize: 10.5, fontWeight: '700', lineHeight: 14 }),
    color: COLORS.textSecondary,
  },
  senderRole: {
    ...withFont({ fontSize: 8.5, fontWeight: '800', lineHeight: 11, letterSpacing: 0.4 }),
    color: COLORS.primary,
  },
  time: {
    ...withFont({ fontSize: 9.5, fontWeight: '500', lineHeight: 12 }),
    color: COLORS.textMuted,
  },
  bubble: {
    paddingHorizontal: 13,
    paddingVertical: 10,
    borderRadius: RADII.md,
  },
  bubbleOther: {
    backgroundColor: '#f1f5f9',
    borderTopLeftRadius: 4,
  },
  bubbleOwn: {
    backgroundColor: COLORS.primary,
    borderTopRightRadius: 4,
  },
  bubbleText: {
    ...withFont({ fontSize: 13, fontWeight: '500', lineHeight: 19 }),
    color: COLORS.textPrimary,
  },
  langTag: {
    ...withFont({ fontSize: 8.5, fontWeight: '700', lineHeight: 11, letterSpacing: 0.5 }),
    color: COLORS.textMuted,
  },
  composer: {
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
    padding: SPACING.md,
    gap: SPACING.sm,
    backgroundColor: COLORS.surface,
  },
  quickRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: SPACING.sm,
  },
  languageRow: {
    flexDirection: 'row',
    gap: 3,
    padding: 3,
    borderRadius: RADII.sm,
    backgroundColor: '#f1f5f9',
  },
  langChip: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: RADII.xs,
  },
  langChipActive: {
    backgroundColor: COLORS.surface,
    ...SHADOWS.card,
  },
  langText: {
    ...withFont({ fontSize: 9.5, fontWeight: '800', lineHeight: 12 }),
    color: COLORS.textMuted,
  },
  langTextActive: {
    color: COLORS.primary,
  },
  templateChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 9,
    paddingVertical: 5,
    borderRadius: RADII.pill,
    backgroundColor: COLORS.primaryLight,
  },
  templateText: {
    ...withFont({ fontSize: 10.5, fontWeight: '700', lineHeight: 14 }),
    color: COLORS.primary,
  },
  inputRow: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    gap: SPACING.sm,
  },
  input: {
    ...withFont({ fontSize: 13, fontWeight: '500', lineHeight: 19 }),
    flex: 1,
    minWidth: 0,
    minHeight: 44,
    maxHeight: 110,
    borderRadius: RADII.md,
    borderWidth: 1,
    borderColor: COLORS.border,
    paddingHorizontal: 12,
    paddingVertical: 10,
    color: COLORS.textPrimary,
    outlineStyle: 'none' as never,
  },
  send: {
    width: 44,
    height: 44,
    borderRadius: RADII.md,
    backgroundColor: COLORS.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
