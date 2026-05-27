import React from 'react';
import { View, Text, StyleSheet } from 'react-native';

const STATUS_COLORS: Record<string, { bg: string; text: string }> = {
  ACTIVA:     { bg: '#dbeafe', text: '#1d4ed8' },
  ANULATA:    { bg: '#fee2e2', text: '#991b1b' },
  FINALIZATA: { bg: '#d1fae5', text: '#065f46' },
  NORMAL:     { bg: '#d1fae5', text: '#065f46' },
  ANORMAL:    { bg: '#fee2e2', text: '#991b1b' },
  LIMITA:     { bg: '#fef3c7', text: '#92400e' },
  NECUNOSCUT: { bg: '#f1f5f9', text: '#475569' },
};

export function StatusBadge({ status }: { status?: string }) {
  const cfg = STATUS_COLORS[status ?? ''] ?? { bg: '#f1f5f9', text: '#475569' };
  return (
    <View style={[styles.badge, { backgroundColor: cfg.bg }]}>
      <Text style={[styles.text, { color: cfg.text }]}>{status ?? 'N/A'}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  badge: { alignSelf: 'flex-start', borderRadius: 99, paddingHorizontal: 10, paddingVertical: 3, marginTop: 6 },
  text: { fontSize: 12, fontWeight: '700' },
});
