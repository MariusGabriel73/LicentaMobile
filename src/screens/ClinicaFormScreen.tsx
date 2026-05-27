import React, { useEffect, useState } from 'react';
import { Text, TextInput, TouchableOpacity, StyleSheet, ScrollView, Alert, ActivityIndicator } from 'react-native';
import { useNavigation, useRoute } from '@react-navigation/native';
import { createClinica, updateClinica } from '../api/entities';
import type { IClinica } from '../types';

export default function ClinicaFormScreen() {
  const navigation = useNavigation<any>();
  const route = useRoute<any>();
  const existing: IClinica | undefined = route.params?.item;

  const [nume, setNume] = useState(existing?.nume ?? '');
  const [telefon, setTelefon] = useState(existing?.telefon ?? '');
  const [email, setEmail] = useState(existing?.email ?? '');
  const [saving, setSaving] = useState(false);

  useEffect(() => { navigation.setOptions({ title: existing ? 'Editează clinică' : 'Clinică nouă' }); }, []);

  const save = async () => {
    if (!nume) { Alert.alert('Eroare', 'Numele este obligatoriu.'); return; }
    setSaving(true);
    try {
      const payload: IClinica = { nume, telefon, email };
      if (existing?.id) await updateClinica(existing.id, { ...payload, id: existing.id });
      else await createClinica(payload);
      navigation.goBack();
    } catch { Alert.alert('Eroare', 'Nu s-a putut salva.'); }
    finally { setSaving(false); }
  };

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      <Text style={styles.label}>Nume *</Text>
      <TextInput style={styles.input} value={nume} onChangeText={setNume} placeholder="Numele clinicii" />
      <Text style={styles.label}>Telefon</Text>
      <TextInput style={styles.input} value={telefon} onChangeText={setTelefon} keyboardType="phone-pad" placeholder="02x xxx xxxx" />
      <Text style={styles.label}>Email</Text>
      <TextInput style={styles.input} value={email} onChangeText={setEmail} keyboardType="email-address" autoCapitalize="none" placeholder="contact@clinica.ro" />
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
  saveBtn: { backgroundColor: '#3498db', borderRadius: 10, padding: 16, alignItems: 'center', marginTop: 24 },
  saveBtnText: { color: '#fff', fontSize: 16, fontWeight: '700' },
});
