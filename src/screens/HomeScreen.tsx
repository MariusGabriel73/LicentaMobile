import React from 'react';
import { View, Text, TouchableOpacity, StyleSheet, ScrollView } from 'react-native';
import { useNavigation } from '@react-navigation/native';

const menuItems = [
  { label: 'Programări', screen: 'Programari', icon: '📅' },
  { label: 'Pacienți', screen: 'Pacienti', icon: '👤' },
  { label: 'Medici', screen: 'Medici', icon: '🩺' },
  { label: 'Clinici', screen: 'Clinici', icon: '🏥' },
  { label: 'Fișe Medicale', screen: 'FiseMedicale', icon: '📋' },
  { label: 'Analize', screen: 'AnalizeMedicale', icon: '🔬' },
  { label: 'Rapoarte', screen: 'Rapoarte', icon: '📊' },
];

export default function HomeScreen() {
  const navigation = useNavigation<any>();

  return (
    <ScrollView contentContainerStyle={styles.container}>
      <Text style={styles.title}>Medical System</Text>
      <View style={styles.grid}>
        {menuItems.map(item => (
          <TouchableOpacity
            key={item.screen}
            style={styles.card}
            onPress={() => navigation.navigate(item.screen)}
            activeOpacity={0.7}
          >
            <Text style={styles.icon}>{item.icon}</Text>
            <Text style={styles.label}>{item.label}</Text>
          </TouchableOpacity>
        ))}
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { padding: 20, backgroundColor: '#f5f5f5', flexGrow: 1 },
  title: { fontSize: 24, fontWeight: '800', color: '#1e293b', marginBottom: 24 },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 14 },
  card: {
    backgroundColor: '#fff', borderRadius: 14, padding: 22,
    alignItems: 'center', width: '46%',
    shadowColor: '#000', shadowOpacity: 0.08, shadowRadius: 6, shadowOffset: { width: 0, height: 2 }, elevation: 3,
  },
  icon: { fontSize: 34, marginBottom: 10 },
  label: { fontSize: 14, fontWeight: '700', color: '#1e293b', textAlign: 'center' },
});
