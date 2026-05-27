import React, { useEffect, useState } from 'react';
import { View, Text, TextInput, TouchableOpacity, StyleSheet, ScrollView, Alert, ActivityIndicator } from 'react-native';
import { useNavigation, useRoute } from '@react-navigation/native';
import { createPacient, updatePacient } from '../api/entities';
import type { IPacient } from '../types';

export default function PacientFormScreen() {
  const navigation = useNavigation<any>();
  const route = useRoute<any>();
  const existing: IPacient | undefined = route.params?.item;

  const [cnp, setCnp] = useState(existing?.cnp ?? '');
  const [telefon, setTelefon] = useState(existing?.telefon ?? '');
  const [dataNasterii, setDataNasterii] = useState(existing?.dataNasterii ?? '');
  const [adresa, setAdresa] = useState(existing?.adresa ?? '');
  const [saving, setSaving] = useState(false);

  useEffect(() => { navigation.setOptions({ title: existing ? 'Editează pacient' : 'Pacient nou' }); }, []);

  const save = async () => {
    if (!cnp) { Alert.alert('Eroare', 'CNP-ul este obligatoriu.'); return; }
    setSaving(true);
    try {
      const payload: IPacient = { cnp, telefon, dataNasterii, adresa };
      if (existing?.id) await updatePacient(existing.id, { ...payload, id: existing.id });
      else await createPacient(payload);
      navigation.goBack();
    } catch { Alert.alert('Eroare', 'Nu s-a putut salva.'); }
    finally { setSaving(false); }
  };

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      <Text style={styles.label}>CNP *</Text>
      <TextInput style={styles.input} value={cnp} onChangeText={setCnp} placeholder="13 cifre" keyboardType="numeric" />
      <Text style={styles.label}>Telefon</Text>
      <TextInput style={styles.input} value={telefon} onChangeText={setTelefon} placeholder="07xx xxx xxx" keyboardType="phone-pad" />
      <Text style={styles.label}>Data nașterii (YYYY-MM-DD)</Text>
      <TextInput style={styles.input} value={dataNasterii} onChangeText={setDataNasterii} placeholder="ex: 1990-05-15" />
      <Text style={styles.label}>Adresă</Text>
      <TextInput style={[styles.input, styles.textarea]} value={adresa} onChangeText={setAdresa} multiline placeholder="Strada, nr, oraș..." />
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
  textarea: { height: 80, textAlignVertical: 'top' },
  saveBtn: { backgroundColor: '#3498db', borderRadius: 10, padding: 16, alignItems: 'center', marginTop: 24 },
  saveBtnText: { color: '#fff', fontSize: 16, fontWeight: '700' },
});
