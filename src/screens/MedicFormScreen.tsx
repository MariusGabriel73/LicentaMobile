import React, { useEffect, useState } from 'react';
import { View, Text, TextInput, TouchableOpacity, StyleSheet, ScrollView, Alert, ActivityIndicator, Switch } from 'react-native';
import { useNavigation, useRoute } from '@react-navigation/native';
import { createMedic, updateMedic } from '../api/entities';
import type { IMedic } from '../types';

export default function MedicFormScreen() {
  const navigation = useNavigation<any>();
  const route = useRoute<any>();
  const existing: IMedic | undefined = route.params?.item;

  const [gradProfesional, setGradProfesional] = useState(existing?.gradProfesional ?? '');
  const [telefon, setTelefon] = useState(existing?.telefon ?? '');
  const [disponibil, setDisponibil] = useState(existing?.disponibil ?? true);
  const [saving, setSaving] = useState(false);

  useEffect(() => { navigation.setOptions({ title: existing ? 'Editează medic' : 'Medic nou' }); }, []);

  const save = async () => {
    setSaving(true);
    try {
      const payload: IMedic = { gradProfesional, telefon, disponibil };
      if (existing?.id) await updateMedic(existing.id, { ...payload, id: existing.id });
      else await createMedic(payload);
      navigation.goBack();
    } catch { Alert.alert('Eroare', 'Nu s-a putut salva.'); }
    finally { setSaving(false); }
  };

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      <Text style={styles.label}>Grad profesional</Text>
      <TextInput style={styles.input} value={gradProfesional} onChangeText={setGradProfesional} placeholder="ex: Medic primar" />
      <Text style={styles.label}>Telefon</Text>
      <TextInput style={styles.input} value={telefon} onChangeText={setTelefon} placeholder="07xx xxx xxx" keyboardType="phone-pad" />
      <View style={styles.switchRow}>
        <Text style={styles.label}>Disponibil</Text>
        <Switch value={disponibil} onValueChange={setDisponibil} trackColor={{ true: '#3498db' }} />
      </View>
      <TouchableOpacity style={styles.saveBtn} onPress={save} disabled={saving}>
        {saving ? <ActivityIndicator color="#fff" /> : <Text style={styles.saveBtnText}>Salvează</Text>}
      </TouchableOpacity>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#f5f5f5' },
  content: { padding: 20 },
  label: { fontSize: 13, fontWeight: '600', color: '#7f8c8d', marginBottom: 6, marginTop: 14, textTransform: 'uppercase' },
  input: { backgroundColor: '#fff', borderRadius: 8, padding: 12, fontSize: 15, borderWidth: 1, borderColor: '#e5e7eb' },
  switchRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginTop: 14 },
  saveBtn: { backgroundColor: '#3498db', borderRadius: 10, padding: 16, alignItems: 'center', marginTop: 24 },
  saveBtnText: { color: '#fff', fontSize: 16, fontWeight: '700' },
});
