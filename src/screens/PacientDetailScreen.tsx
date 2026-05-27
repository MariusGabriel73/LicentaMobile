import React, { useEffect, useState } from 'react';
import {
  View, Text, StyleSheet, ScrollView, TouchableOpacity, Alert, ActivityIndicator,
} from 'react-native';
import { useNavigation, useRoute } from '@react-navigation/native';
import { getPacient, deletePacient, getProgramari } from '../api/entities';
import { StatusBadge } from '../components/StatusBadge';
import type { IPacient, IProgramare } from '../types';

function Row({ label, value }: { label: string; value?: string | null }) {
  if (!value) return null;
  return (
    <View style={styles.row}>
      <Text style={styles.label}>{label}</Text>
      <Text style={styles.value}>{value}</Text>
    </View>
  );
}

export default function PacientDetailScreen() {
  const navigation = useNavigation<any>();
  const route = useRoute<any>();
  const pacientId: number = route.params?.id;

  const [pacient, setPacient] = useState<IPacient | null>(null);
  const [programari, setProgramari] = useState<IProgramare[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.all([
      getPacient(pacientId),
      getProgramari(),
    ]).then(([p, prog]) => {
      setPacient(p);
      setProgramari(prog.filter(pr => pr.pacient?.id === pacientId));
    }).finally(() => setLoading(false));

    navigation.setOptions({
      title: 'Detalii pacient',
      headerRight: () => (
        <TouchableOpacity
          onPress={() => navigation.navigate('PacientForm', { item: pacient })}
          style={{ marginRight: 16 }}
        >
          <Text style={{ color: '#3498db', fontWeight: '700', fontSize: 15 }}>Editează</Text>
        </TouchableOpacity>
      ),
    });
  }, [pacientId]);

  // Actualizează headerRight după ce pacient e încărcat
  useEffect(() => {
    if (!pacient) return;
    navigation.setOptions({
      headerRight: () => (
        <TouchableOpacity
          onPress={() => navigation.navigate('PacientForm', { item: pacient })}
          style={{ marginRight: 16 }}
        >
          <Text style={{ color: '#3498db', fontWeight: '700', fontSize: 15 }}>Editează</Text>
        </TouchableOpacity>
      ),
    });
  }, [pacient]);

  const confirmDelete = () =>
    Alert.alert('Șterge pacient', 'Această acțiune este ireversibilă.', [
      { text: 'Anulează', style: 'cancel' },
      {
        text: 'Șterge', style: 'destructive', onPress: async () => {
          await deletePacient(pacientId);
          navigation.goBack();
        },
      },
    ]);

  if (loading) return <ActivityIndicator style={{ flex: 1 }} size="large" color="#3498db" />;
  if (!pacient) return <Text style={{ textAlign: 'center', marginTop: 40 }}>Pacientul nu a fost găsit.</Text>;

  const numePacient = pacient.user
    ? `${pacient.user.lastName ?? ''} ${pacient.user.firstName ?? ''}`.trim()
    : pacient.cnp ?? 'Pacient';

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>

      {/* Antet */}
      <View style={styles.header}>
        <View style={styles.avatar}>
          <Text style={styles.avatarText}>{numePacient[0]?.toUpperCase() ?? 'P'}</Text>
        </View>
        <Text style={styles.name}>{numePacient}</Text>
        {pacient.user?.login && <Text style={styles.login}>@{pacient.user.login}</Text>}
      </View>

      {/* Date personale */}
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Date personale</Text>
        <Row label="CNP" value={pacient.cnp} />
        <Row label="Data nașterii" value={pacient.dataNasterii} />
        <Row label="Telefon" value={pacient.telefon} />
        <Row label="Adresă" value={pacient.adresa} />
        <Row label="Email" value={pacient.user?.email} />
      </View>

      {/* Programări */}
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Programări ({programari.length})</Text>
        {programari.length === 0 ? (
          <Text style={styles.empty}>Nicio programare înregistrată.</Text>
        ) : (
          programari.map(pr => (
            <View key={pr.id} style={styles.appointmentCard}>
              <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                <View style={{ flex: 1 }}>
                  <Text style={styles.appointmentDate}>
                    {pr.dataProgramare ? new Date(pr.dataProgramare).toLocaleString('ro-RO') : '—'}
                  </Text>
                  <Text style={styles.appointmentDoctor}>
                    Dr. {pr.medic?.user
                      ? `${pr.medic.user.lastName} ${pr.medic.user.firstName}`
                      : pr.medic?.gradProfesional ?? '—'}
                  </Text>
                  {pr.clinica && <Text style={styles.appointmentClinic}>{pr.clinica.nume}</Text>}
                  {pr.observatii ? <Text style={styles.appointmentObs}>{pr.observatii}</Text> : null}
                </View>
                <StatusBadge status={pr.status} />
              </View>
            </View>
          ))
        )}
      </View>

      {/* Buton șterge */}
      <TouchableOpacity style={styles.deleteBtn} onPress={confirmDelete}>
        <Text style={styles.deleteBtnText}>Șterge pacient</Text>
      </TouchableOpacity>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#f5f5f5' },
  content: { padding: 20, paddingBottom: 40 },
  header: { alignItems: 'center', marginBottom: 24 },
  avatar: {
    width: 72, height: 72, borderRadius: 36,
    backgroundColor: '#3498db', alignItems: 'center', justifyContent: 'center', marginBottom: 12,
  },
  avatarText: { fontSize: 30, fontWeight: '700', color: '#fff' },
  name: { fontSize: 20, fontWeight: '800', color: '#1e293b' },
  login: { fontSize: 14, color: '#7f8c8d', marginTop: 2 },
  section: {
    backgroundColor: '#fff', borderRadius: 12, padding: 16, marginBottom: 16,
    shadowColor: '#000', shadowOpacity: 0.05, shadowRadius: 4, shadowOffset: { width: 0, height: 2 },
  },
  sectionTitle: { fontSize: 13, fontWeight: '700', color: '#94a3b8', textTransform: 'uppercase', marginBottom: 12, letterSpacing: 0.5 },
  row: { flexDirection: 'row', justifyContent: 'space-between', paddingVertical: 8, borderBottomWidth: 1, borderBottomColor: '#f1f5f9' },
  label: { fontSize: 14, color: '#7f8c8d', flex: 1 },
  value: { fontSize: 14, color: '#1e293b', fontWeight: '600', flex: 2, textAlign: 'right' },
  empty: { color: '#aaa', fontSize: 14, textAlign: 'center', paddingVertical: 12 },
  appointmentCard: {
    borderWidth: 1, borderColor: '#e5e7eb', borderRadius: 10, padding: 12, marginBottom: 10,
  },
  appointmentDate: { fontSize: 13, fontWeight: '700', color: '#1e293b' },
  appointmentDoctor: { fontSize: 13, color: '#3498db', marginTop: 2 },
  appointmentClinic: { fontSize: 12, color: '#7f8c8d', marginTop: 1 },
  appointmentObs: { fontSize: 12, color: '#94a3b8', marginTop: 4, fontStyle: 'italic' },
  deleteBtn: {
    backgroundColor: '#fee2e2', borderRadius: 12, padding: 16, alignItems: 'center',
    borderWidth: 1, borderColor: '#fecaca', marginTop: 8,
  },
  deleteBtnText: { color: '#991b1b', fontWeight: '700', fontSize: 15 },
});
