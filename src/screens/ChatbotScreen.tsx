import React, { useState, useRef, useCallback } from 'react';
import {
  View, Text, TextInput, TouchableOpacity, FlatList,
  StyleSheet, KeyboardAvoidingView, Platform, ActivityIndicator,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { C, RADIUS } from '../theme';

const CHATBOT_URL = 'http://localhost:8000';

interface Message {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  contentEn: string;
}

async function callChat(messageRo: string, historyEn: { role: string; content: string }[]) {
  const res = await fetch(`${CHATBOT_URL}/chat`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ message: messageRo, history: historyEn }),
  });
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  return res.json() as Promise<{ response: string; message_en: string; response_en: string }>;
}

export default function ChatbotScreen() {
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const listRef = useRef<FlatList>(null);

  const handleSend = useCallback(async () => {
    const text = input.trim();
    if (!text || loading) return;
    setInput('');

    const tempId = `u-${Date.now()}`;
    const optimistic: Message = { id: tempId, role: 'user', content: text, contentEn: '' };

    setMessages(prev => {
      setTimeout(() => listRef.current?.scrollToEnd({ animated: true }), 50);
      return [...prev, optimistic];
    });
    setLoading(true);

    try {
      const historyEn = messages
        .filter(m => m.contentEn)
        .map(m => ({ role: m.role, content: m.contentEn }));

      const { response, message_en, response_en } = await callChat(text, historyEn);

      setMessages(prev => [
        ...prev.map(m => m.id === tempId ? { ...m, contentEn: message_en } : m),
        { id: `a-${Date.now()}`, role: 'assistant', content: response, contentEn: response_en },
      ]);
    } catch {
      setMessages(prev => [...prev, {
        id: `e-${Date.now()}`,
        role: 'assistant',
        content: 'Nu am putut obține un răspuns. Verifică dacă serviciul AI este pornit.',
        contentEn: '',
      }]);
    } finally {
      setLoading(false);
      setTimeout(() => listRef.current?.scrollToEnd({ animated: true }), 100);
    }
  }, [input, loading, messages]);

  return (
    <KeyboardAvoidingView
      style={styles.root}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      keyboardVerticalOffset={Platform.OS === 'ios' ? 90 : 0}
    >
      <FlatList
        ref={listRef}
        data={messages}
        keyExtractor={m => m.id}
        style={styles.list}
        contentContainerStyle={styles.listContent}
        onContentSizeChange={() => listRef.current?.scrollToEnd({ animated: false })}
        ListEmptyComponent={
          <View style={styles.empty}>
            <View style={styles.emptyIcon}>
              <Ionicons name="chatbubble-ellipses-outline" size={36} color={C.primary} />
            </View>
            <Text style={styles.emptyTitle}>MedBot</Text>
            <Text style={styles.emptyDesc}>
              Asistentul tău medical virtual. Pune întrebări despre simptome, medicamente sau proceduri medicale.
            </Text>
            <View style={styles.suggestions}>
              {['Ce este tensiunea arterială?', 'Când mă duc la urgențe?', 'Ce înseamnă hemoglobina?'].map(s => (
                <TouchableOpacity key={s} style={styles.suggestion} onPress={() => setInput(s)} activeOpacity={0.7}>
                  <Text style={styles.suggestionText}>{s}</Text>
                </TouchableOpacity>
              ))}
            </View>
          </View>
        }
        renderItem={({ item }) => <Bubble msg={item} />}
      />

      {loading && (
        <View style={styles.typingRow}>
          <View style={styles.avatar}>
            <Ionicons name="medkit-outline" size={13} color={C.primary} />
          </View>
          <View style={styles.typingBubble}>
            <ActivityIndicator size="small" color={C.text2} style={{ marginRight: 8 }} />
            <Text style={styles.typingText}>MedBot răspunde...</Text>
          </View>
        </View>
      )}

      <View style={styles.inputRow}>
        <TextInput
          style={styles.input}
          value={input}
          onChangeText={setInput}
          placeholder="Scrie un mesaj..."
          placeholderTextColor={C.text2}
          multiline
          maxLength={500}
        />
        <TouchableOpacity
          style={[styles.sendBtn, (!input.trim() || loading) && styles.sendBtnOff]}
          onPress={handleSend}
          disabled={!input.trim() || loading}
          activeOpacity={0.75}
        >
          <Ionicons name="send" size={17} color={C.white} />
        </TouchableOpacity>
      </View>
    </KeyboardAvoidingView>
  );
}

function Bubble({ msg }: { msg: Message }) {
  const isUser = msg.role === 'user';
  return (
    <View style={[styles.row, isUser ? styles.rowUser : styles.rowBot]}>
      {!isUser && (
        <View style={styles.avatar}>
          <Ionicons name="medkit-outline" size={13} color={C.primary} />
        </View>
      )}
      <View style={[styles.bubble, isUser ? styles.bubbleUser : styles.bubbleBot]}>
        <Text style={[styles.bubbleText, isUser ? styles.bubbleTextUser : styles.bubbleTextBot]}>
          {msg.content}
        </Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: C.bg },

  list: { flex: 1 },
  listContent: { paddingHorizontal: 16, paddingTop: 16, paddingBottom: 8, flexGrow: 1 },

  empty: { flex: 1, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 32, paddingTop: 40 },
  emptyIcon: {
    width: 72, height: 72, borderRadius: 36,
    backgroundColor: C.primaryLight, alignItems: 'center', justifyContent: 'center', marginBottom: 16,
  },
  emptyTitle: { fontSize: 20, fontWeight: '800', color: C.text, marginBottom: 8 },
  emptyDesc: { fontSize: 14, color: C.text2, textAlign: 'center', lineHeight: 20, marginBottom: 24 },
  suggestions: { gap: 8, width: '100%' },
  suggestion: {
    backgroundColor: C.white, borderRadius: RADIUS.md,
    borderWidth: 1, borderColor: C.border,
    paddingHorizontal: 16, paddingVertical: 12,
  },
  suggestionText: { fontSize: 14, color: C.primary, fontWeight: '600' },

  row: { flexDirection: 'row', alignItems: 'flex-end', marginBottom: 10 },
  rowUser: { justifyContent: 'flex-end' },
  rowBot: { justifyContent: 'flex-start' },

  avatar: {
    width: 28, height: 28, borderRadius: 14,
    backgroundColor: C.primaryLight,
    alignItems: 'center', justifyContent: 'center',
    marginRight: 8, flexShrink: 0,
  },

  bubble: { maxWidth: '78%', borderRadius: 18, paddingHorizontal: 14, paddingVertical: 10 },
  bubbleUser: { backgroundColor: C.primary, borderBottomRightRadius: 4 },
  bubbleBot: { backgroundColor: C.white, borderWidth: 1, borderColor: C.border, borderBottomLeftRadius: 4 },
  bubbleText: { fontSize: 14, lineHeight: 20 },
  bubbleTextUser: { color: C.white },
  bubbleTextBot: { color: C.text },

  typingRow: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 16, paddingBottom: 8 },
  typingBubble: {
    flexDirection: 'row', alignItems: 'center',
    backgroundColor: C.white, borderRadius: 18, borderWidth: 1, borderColor: C.border,
    paddingHorizontal: 14, paddingVertical: 10,
  },
  typingText: { fontSize: 13, color: C.text2 },

  inputRow: {
    flexDirection: 'row', alignItems: 'flex-end', gap: 10,
    paddingHorizontal: 16, paddingVertical: 12,
    backgroundColor: C.white, borderTopWidth: 1, borderTopColor: C.border,
  },
  input: {
    flex: 1, backgroundColor: C.bg, borderRadius: RADIUS.md,
    borderWidth: 1, borderColor: C.border,
    paddingHorizontal: 14, paddingVertical: 10,
    fontSize: 14, color: C.text, maxHeight: 120,
  },
  sendBtn: {
    width: 42, height: 42, borderRadius: 21,
    backgroundColor: C.primary, alignItems: 'center', justifyContent: 'center',
  },
  sendBtnOff: { backgroundColor: C.border },
});
