import React from 'react';
import { View, Text, TouchableOpacity, StyleSheet, ScrollView } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { Ionicons } from '@expo/vector-icons';
import { C, RADIUS } from '../../theme';

const SECTIUNI: {
  icon: React.ComponentProps<typeof Ionicons>['name'];
  label: string;
  desc: string;
  screen: string;
}[] = [
  { icon: 'calendar-outline',      label: 'Programările mele', desc: 'Istoric și programări active',        screen: 'ToateProgramarile' },
  { icon: 'flask-outline',         label: 'Analize medicale',  desc: 'Rezultatele analizelor de laborator', screen: 'AnalizeMain' },
  { icon: 'albums-outline',        label: 'RMN / DICOM',        desc: 'Imagistică medicală și investigații', screen: 'RmnViewer' },
  { icon: 'document-text-outline', label: 'Rețete medicale',   desc: 'Rețete și fișe scrise de medic',      screen: 'Retete' },
];

export default function DosarulMeuScreen() {
  const navigation = useNavigation<any>();

  return (
    <ScrollView style={styles.root} contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
      <Text style={styles.pageTitle}>Dosarul meu medical</Text>

      {SECTIUNI.map(item => (
        <TouchableOpacity
          key={item.screen}
          style={styles.row}
          onPress={() => navigation.navigate(item.screen)}
          activeOpacity={0.75}
        >
          <View style={styles.iconBox}>
            <Ionicons name={item.icon} size={24} color={C.primary} />
          </View>
          <View style={styles.rowText}>
            <Text style={styles.rowLabel}>{item.label}</Text>
            <Text style={styles.rowDesc}>{item.desc}</Text>
          </View>
          <Ionicons name="chevron-forward" size={18} color={C.text2} />
        </TouchableOpacity>
      ))}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: C.bg },
  content: { paddingHorizontal: 20, paddingTop: 24, paddingBottom: 40 },

  pageTitle: { fontSize: 13, fontWeight: '700', color: C.text2, textTransform: 'uppercase', letterSpacing: 1, marginBottom: 16 },

  row: {
    backgroundColor: C.white, borderRadius: RADIUS.md,
    flexDirection: 'row', alignItems: 'center', padding: 16,
    marginBottom: 10, borderWidth: 1, borderColor: C.border,
  },
  iconBox: { width: 48, height: 48, borderRadius: RADIUS.sm, backgroundColor: C.primaryLight, alignItems: 'center', justifyContent: 'center', marginRight: 14 },
  rowText: { flex: 1 },
  rowLabel: { fontSize: 15, fontWeight: '700', color: C.text, marginBottom: 3 },
  rowDesc: { fontSize: 12, color: C.text2 },
});
