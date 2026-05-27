import React, { useEffect, useState } from 'react';
import { Text, TextInput, TouchableOpacity, StyleSheet, ScrollView, Alert, ActivityIndicator } from 'react-native';
import { useNavigation, useRoute } from '@react-navigation/native';
import { createFisaMedicala, updateFisaMedicala } from '../api/entities';
import type { IFisaMedicala } from '../types';

export default function FisaMedicalaFormScreen() {
  const navigation = useNavigation<any>();
  const route = useRoute<any>();
  const existing: IFisaMedicala | undefined = route.params?.item;

  const [diagnostic, setDiagnostic] = useState(existing?.diagnostic ?? '');
  const [tratament, setTratament] = useState(existing?.tratament ?? '');
  const [recomandari, setRecomandari] = useState(existing?.recomandari ?? '');
  const [dataConsultatie, setDataConsultatie] = useState(existing?.dataConsultatie?.slice(0, 10) ?? '');
  const [saving, setSaving] = useState(false);

  useEffect(() => { navigation.setOptions({ title: existing ? 'Editează fișă' : 'Fișă nouă' }); }, []);

  const save = async () => {
    setSaving(true);
    try {
      const payload: IFisaMedicala = { diagnostic, tratament, recomandari, dataConsultatie: dataConsultatie ? new Date(dataConsultatie).toISOString() : undefined };
      if (existing?.id) await updateFisaMedicala(existing.id, { ...payload, id: existing.id });
      else await createFisaMedicala(payload);
      navigation.goBack();
    } catch { Alert.alert('Eroare', 'Nu s-a putut salva.'); }
    finally { setSaving(false); }
  };

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      <Text style={styles.label}>Data consultației (YYYY-MM-DD)</Text>
      <TextInput style={styles.input} value={dataConsultatie} onChangeText={setDataConsultatie} placeholder="ex: 2025-06-01" />
      <Text style={styles.label}>Diagnostic</Text>
      <TextInput style={[styles.input, styles.area]} value={diagnostic} onChangeText={setDiagnostic} multiline placeholder="Diagnosticul pacientului..." />
      <Text style={styles.label}>Tratament</Text>
      <TextInput style={[styles.input, styles.area]} value={tratament} onChangeText={setTratament} multiline placeholder="Tratamentul prescris..." />
      <Text style={styles.label}>Recomandări</Text>
      <TextInput style={[styles.input, styles.area]} value={recomandari} onChangeText={setRecomandari} multiline placeholder="Recomandări și observații..." />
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
  area: { height: 90, textAlignVertical: 'top' },
  saveBtn: { backgroundColor: '#3498db', borderRadius: 10, padding: 16, alignItems: 'center', marginTop: 24 },
  saveBtnText: { color: '#fff', fontSize: 16, fontWeight: '700' },
});
