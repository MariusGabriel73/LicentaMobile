import React, { useEffect, useState } from 'react';
import {
  View, Text, TextInput, TouchableOpacity, StyleSheet, ScrollView, Alert, ActivityIndicator,
} from 'react-native';
import { useNavigation, useRoute } from '@react-navigation/native';
import { createProgramare, updateProgramare, getPacienti, getMedici, getClinici } from '../api/entities';
import { useAuth } from '../context/AuthContext';
import type { IProgramare, IPacient, IMedic, IClinica } from '../types';

export default function ProgramareFormScreen() {
  const navigation = useNavigation<any>();
  const route = useRoute<any>();
  const existing: IProgramare | undefined = route.params?.item;
  const { isPacient, pacient } = useAuth();

  const [dataProgramare, setDataProgramare] = useState(existing?.dataProgramare?.slice(0, 16) ?? '');
  const [status, setStatus] = useState<string>(existing?.status ?? 'ACTIVA');
  const [observatii, setObservatii] = useState(existing?.observatii ?? '');
  const [pacienti, setPacienti] = useState<IPacient[]>([]);
  const [medici, setMedici] = useState<IMedic[]>([]);
  const [clinici, setClinici] = useState<IClinica[]>([]);
  // Dacă e pacient logat, preia automat ID-ul lui; altfel din form
  const [pacientId, setPacientId] = useState<number | undefined>(
    isPacient && pacient?.id ? pacient.id : existing?.pacient?.id
  );
  const [medicId, setMedicId] = useState<number | undefined>(existing?.medic?.id);
  const [clinicaId, setClinicaId] = useState<number | undefined>(existing?.clinica?.id);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    const promises: Promise<any>[] = [getMedici(), getClinici()];
    if (!isPacient) promises.unshift(getPacienti());

    Promise.all(isPacient ? promises : promises).then(results => {
      if (!isPacient) {
        setPacienti(results[0]);
        setMedici(results[1]);
        setClinici(results[2]);
      } else {
        setMedici(results[0]);
        setClinici(results[1]);
      }
    });

    navigation.setOptions({ title: existing ? 'Editează programare' : 'Programare nouă' });
  }, []);

  const save = async () => {
    if (!dataProgramare) { Alert.alert('Eroare', 'Completează data programării.'); return; }
    if (!medicId) { Alert.alert('Eroare', 'Selectează un medic.'); return; }
    if (!clinicaId) { Alert.alert('Eroare', 'Selectează o clinică.'); return; }
    setSaving(true);
    try {
      const payload: IProgramare = {
        dataProgramare: new Date(dataProgramare).toISOString(),
        status: status as any,
        observatii,
        pacient: pacientId ? { id: pacientId } : undefined,
        medic: medicId ? { id: medicId } : undefined,
        clinica: clinicaId ? { id: clinicaId } : undefined,
      };
      if (existing?.id) await updateProgramare(existing.id, { ...payload, id: existing.id });
      else await createProgramare(payload);
      navigation.goBack();
    } catch { Alert.alert('Eroare', 'Nu s-a putut salva.'); }
    finally { setSaving(false); }
  };

  const STATUSES = ['ACTIVA', 'ANULATA', 'FINALIZATA'];

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>

      {/* Pacient — afișat doar dacă nu e logat ca pacient */}
      {isPacient && pacient ? (
        <View style={styles.pacientInfo}>
          <Text style={styles.pacientLabel}>Pacient</Text>
          <Text style={styles.pacientName}>
            {pacient.user ? `${pacient.user.lastName} ${pacient.user.firstName}` : pacient.cnp}
          </Text>
        </View>
      ) : (
        <>
          <Text style={styles.label}>Pacient</Text>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.hscroll}>
            {pacienti.map(p => (
              <TouchableOpacity key={p.id} style={[styles.chip, pacientId === p.id && styles.chipActive]} onPress={() => setPacientId(p.id)}>
                <Text style={[styles.chipText, pacientId === p.id && styles.chipTextActive]}>
                  {p.user ? `${p.user.lastName} ${p.user.firstName}` : p.cnp}
                </Text>
              </TouchableOpacity>
            ))}
          </ScrollView>
        </>
      )}

      <Text style={styles.label}>Data programării</Text>
      <TextInput
        style={styles.input}
        value={dataProgramare}
        onChangeText={setDataProgramare}
        placeholder="YYYY-MM-DDTHH:MM  ex: 2025-06-01T10:00"
      />

      <Text style={styles.label}>Status</Text>
      <View style={styles.pills}>
        {STATUSES.map(s => (
          <TouchableOpacity key={s} style={[styles.pill, status === s && styles.pillActive]} onPress={() => setStatus(s)}>
            <Text style={[styles.pillText, status === s && styles.pillTextActive]}>{s}</Text>
          </TouchableOpacity>
        ))}
      </View>

      <Text style={styles.label}>Observații</Text>
      <TextInput style={[styles.input, styles.textarea]} value={observatii} onChangeText={setObservatii} multiline placeholder="Observații opționale..." />

      <Text style={styles.label}>Medic *</Text>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.hscroll}>
        {medici.map(m => (
          <TouchableOpacity key={m.id} style={[styles.chip, medicId === m.id && styles.chipActive]} onPress={() => setMedicId(m.id)}>
            <Text style={[styles.chipText, medicId === m.id && styles.chipTextActive]}>
              Dr. {m.user ? `${m.user.lastName} ${m.user.firstName}` : m.gradProfesional}
            </Text>
          </TouchableOpacity>
        ))}
      </ScrollView>

      <Text style={styles.label}>Clinică *</Text>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.hscroll}>
        {clinici.map(c => (
          <TouchableOpacity key={c.id} style={[styles.chip, clinicaId === c.id && styles.chipActive]} onPress={() => setClinicaId(c.id)}>
            <Text style={[styles.chipText, clinicaId === c.id && styles.chipTextActive]}>{c.nume}</Text>
          </TouchableOpacity>
        ))}
      </ScrollView>

      <TouchableOpacity style={styles.saveBtn} onPress={save} disabled={saving}>
        {saving ? <ActivityIndicator color="#fff" /> : <Text style={styles.saveBtnText}>Salvează programarea</Text>}
      </TouchableOpacity>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#f5f5f5' },
  content: { padding: 20, paddingBottom: 40 },
  label: { fontSize: 12, fontWeight: '700', color: '#94a3b8', marginBottom: 8, marginTop: 16, textTransform: 'uppercase', letterSpacing: 0.5 },
  input: { backgroundColor: '#fff', borderRadius: 10, padding: 13, fontSize: 15, borderWidth: 1, borderColor: '#e5e7eb' },
  textarea: { height: 80, textAlignVertical: 'top' },
  pills: { flexDirection: 'row', gap: 8, flexWrap: 'wrap' },
  pill: { paddingHorizontal: 14, paddingVertical: 8, borderRadius: 99, backgroundColor: '#e5e7eb' },
  pillActive: { backgroundColor: '#3498db' },
  pillText: { color: '#374151', fontWeight: '600', fontSize: 13 },
  pillTextActive: { color: '#fff' },
  hscroll: { marginBottom: 4 },
  chip: { paddingHorizontal: 12, paddingVertical: 8, borderRadius: 8, backgroundColor: '#e5e7eb', marginRight: 8, marginBottom: 8 },
  chipActive: { backgroundColor: '#3498db' },
  chipText: { fontSize: 13, color: '#374151', fontWeight: '600' },
  chipTextActive: { color: '#fff' },
  saveBtn: { backgroundColor: '#3498db', borderRadius: 12, padding: 16, alignItems: 'center', marginTop: 24 },
  saveBtnText: { color: '#fff', fontSize: 16, fontWeight: '700' },
  pacientInfo: { backgroundColor: '#eff6ff', borderRadius: 10, padding: 14, marginTop: 4 },
  pacientLabel: { fontSize: 11, fontWeight: '700', color: '#3498db', textTransform: 'uppercase', marginBottom: 4 },
  pacientName: { fontSize: 16, fontWeight: '700', color: '#1e293b' },
});
