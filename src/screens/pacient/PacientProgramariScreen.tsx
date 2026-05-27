import React, { useCallback, useEffect, useState } from 'react';
import { View, Text, TouchableOpacity, Alert, StyleSheet, ScrollView, ActivityIndicator, RefreshControl } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { getProgramariPacient, cancelAppointment } from '../../api/entities';
import { StatusBadge } from '../../components/StatusBadge';
import { useAuth } from '../../context/AuthContext';
import type { IProgramare } from '../../types';

export default function PacientProgramariScreen() {
  const { pacient } = useAuth();
  const navigation = useNavigation<any>();
  const [programari, setProgramari] = useState<IProgramare[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const load = useCallback(async () => {
    if (!pacient?.id) return;
    try {
      const data = await getProgramariPacient(pacient.id);
      setProgramari(data);
    } catch { }
    finally { setLoading(false); setRefreshing(false); }
  }, [pacient?.id]);

  useEffect(() => {
    load();
    navigation.setOptions({
      headerRight: () => (
        <TouchableOpacity onPress={() => navigation.navigate('NouaProgramare')} style={{ marginRight: 16 }}>
          <Text style={{ fontSize: 28, color: '#3498db' }}>+</Text>
        </TouchableOpacity>
      ),
    });
  }, [pacient]);

  const handleCancel = (id: number) =>
    Alert.alert('Anulează programare', 'Ești sigur că vrei să anulezi această programare?', [
      { text: 'Nu', style: 'cancel' },
      {
        text: 'Da, anulează', style: 'destructive', onPress: async () => {
          try {
            await cancelAppointment(id);
            load();
          } catch { Alert.alert('Eroare', 'Nu s-a putut anula.'); }
        },
      },
    ]);

  const viitoare = programari.filter(p => p.status === 'ACTIVA' && p.dataProgramare && new Date(p.dataProgramare) >= new Date());
  const trecute = programari.filter(p => p.status !== 'ACTIVA' || !p.dataProgramare || new Date(p.dataProgramare) < new Date());

  if (loading) return <ActivityIndicator style={{ flex: 1 }} size="large" color="#3498db" />;

  return (
    <ScrollView
      style={styles.container}
      refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => { setRefreshing(true); load(); }} />}
    >
      {/* Programări viitoare */}
      <Text style={styles.sectionTitle}>Programări viitoare</Text>
      {viitoare.length === 0
        ? <Text style={styles.empty}>Nicio programare activă.{'\n'}Apasă + pentru a face o programare nouă.</Text>
        : viitoare.map(p => <AppointmentCard key={p.id} programare={p} onCancel={() => handleCancel(p.id!)} />)
      }

      {/* Istoricul */}
      {trecute.length > 0 && (
        <>
          <Text style={[styles.sectionTitle, { marginTop: 24 }]}>Istoric</Text>
          {trecute.map(p => <AppointmentCard key={p.id} programare={p} past />)}
        </>
      )}
      <View style={{ height: 32 }} />
    </ScrollView>
  );
}

function AppointmentCard({ programare: p, onCancel, past }: { programare: IProgramare; onCancel?: () => void; past?: boolean }) {
  const data = p.dataProgramare ? new Date(p.dataProgramare) : null;
  const medicNume = p.medic?.user
    ? `Dr. ${p.medic.user.lastName} ${p.medic.user.firstName}`
    : p.medic?.gradProfesional ? `Dr. ${p.medic.gradProfesional}` : 'Medic necunoscut';

  return (
    <View style={[styles.card, past && styles.cardPast]}>
      <View style={styles.dateBox}>
        {data ? (
          <>
            <Text style={styles.dateDay}>{data.getDate()}</Text>
            <Text style={styles.dateMon}>{data.toLocaleDateString('ro-RO', { month: 'short' }).toUpperCase()}</Text>
            <Text style={styles.dateTime}>{data.toLocaleTimeString('ro-RO', { hour: '2-digit', minute: '2-digit' })}</Text>
          </>
        ) : <Text style={styles.dateDay}>—</Text>}
      </View>
      <View style={styles.cardBody}>
        <Text style={styles.medicName}>{medicNume}</Text>
        {p.clinica && <Text style={styles.clinicaText}>{p.clinica.nume}</Text>}
        {p.observatii ? <Text style={styles.obs}>{p.observatii}</Text> : null}
        <View style={styles.footer}>
          <StatusBadge status={p.status} />
          {!past && p.status === 'ACTIVA' && onCancel && (
            <TouchableOpacity onPress={onCancel} style={styles.cancelBtn}>
              <Text style={styles.cancelText}>Anulează</Text>
            </TouchableOpacity>
          )}
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#f5f5f5', padding: 16 },
  sectionTitle: { fontSize: 13, fontWeight: '700', color: '#94a3b8', textTransform: 'uppercase', letterSpacing: 0.5, marginBottom: 12 },
  empty: { textAlign: 'center', color: '#aaa', fontSize: 14, lineHeight: 22, marginTop: 20, marginBottom: 20 },
  card: {
    backgroundColor: '#fff', borderRadius: 14, flexDirection: 'row',
    marginBottom: 12, overflow: 'hidden',
    shadowColor: '#000', shadowOpacity: 0.07, shadowRadius: 6, shadowOffset: { width: 0, height: 2 },
  },
  cardPast: { opacity: 0.7 },
  dateBox: { backgroundColor: '#3498db', width: 64, alignItems: 'center', justifyContent: 'center', padding: 10 },
  dateDay: { fontSize: 24, fontWeight: '800', color: '#fff' },
  dateMon: { fontSize: 11, color: '#bde0ff', fontWeight: '700' },
  dateTime: { fontSize: 11, color: '#bde0ff', marginTop: 2 },
  cardBody: { flex: 1, padding: 14 },
  medicName: { fontSize: 15, fontWeight: '700', color: '#1e293b' },
  clinicaText: { fontSize: 13, color: '#3498db', marginTop: 2 },
  obs: { fontSize: 12, color: '#94a3b8', marginTop: 4, fontStyle: 'italic' },
  footer: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: 10 },
  cancelBtn: { paddingHorizontal: 10, paddingVertical: 4, backgroundColor: '#fee2e2', borderRadius: 8 },
  cancelText: { color: '#991b1b', fontWeight: '700', fontSize: 12 },
});
