import React from 'react';
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';

interface Props {
  children: React.ReactNode;
  onPress?: () => void;
}

export function Card({ children, onPress }: Props) {
  const Wrapper = onPress ? TouchableOpacity : View;
  return <Wrapper style={styles.card} onPress={onPress} activeOpacity={0.7}>{children}</Wrapper>;
}

export const cardStyles = StyleSheet.create({
  title: { fontSize: 16, fontWeight: '700', color: '#2c3e50', marginBottom: 4 },
  subtitle: { fontSize: 14, color: '#7f8c8d', marginTop: 2 },
  row: { flexDirection: 'row', alignItems: 'center', marginTop: 4 },
  label: { fontSize: 13, color: '#95a5a6', marginRight: 4 },
  value: { fontSize: 13, color: '#2c3e50' },
});

const styles = StyleSheet.create({
  card: {
    backgroundColor: '#fff',
    borderRadius: 12,
    padding: 16,
    marginBottom: 12,
    shadowColor: '#000',
    shadowOpacity: 0.07,
    shadowRadius: 6,
    shadowOffset: { width: 0, height: 2 },
    elevation: 3,
  },
});
