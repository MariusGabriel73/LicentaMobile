import React, { useCallback, useState } from 'react';
import {
  View, Text, TouchableOpacity, StyleSheet, Alert,
  ActivityIndicator, RefreshControl, SectionList,
} from 'react-native';
import { useNavigation, useFocusEffect } from '@react-navigation/native';
import { Ionicons } from '@expo/vector-icons';
import dayjs from 'dayjs';
import 'dayjs/locale/ro';
import { getProgramariPacient, cancelAppointment } from '../../api/entities';
import { useAuth } from '../../context/AuthContext';
import { C, RADIUS } from '../../theme';
import type { IProgramare } from '../../types';

dayjs.locale('ro');

const LUNI = ['Ian','Feb','Mar','Apr','Mai','Iun','Iul','Aug','Sep','Oct','Nov','Dec'];

function statusColor(s?: string) {
  if (s === 'ACTIVA') return C.primary;
  if (s === 'FINALIZATA') return C.text2;
  if (s === 'ANULATA') return C.text2;
  return C.text2;
}
function statusLabel(s?: string) {
  if (s === 'ACTIVA') return 'Activă';
  if (s === 'FINALIZATA') return 'Finalizată';
  if (s === 'ANULATA') return 'Anulată';
  return s ?? '';
}

export default function ToateProgramarileScreen() {
  const { pacient } = useAuth();
  const navigation = useNavigation<any>();
  const [programari, setProgramari] = useState<IProgramare[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const load = useCallback(async () => {
    if (!pacient?.id) return;
    try { setProgramari(await getProgramariPacient(pacient.id)); }
    catch {} finally { setLoading(false); setRefreshing(false); }
  }, [pacient?.id]);

  useFocusEffect(useCallback(() => { load(); }, [load]));

  const now = new Date();
  const active = programari
    .filter(p => p.status === 'ACTIVA' && p.dataProgramare && new Date(p.dataProgramare) >= now)
    .sort((a, b) => (a.dataProgramare ?? '').localeCompare(b.dataProgramare ?? ''));
  const istoric = programari
    .filter(p => p.status !== 'ACTIVA' || !p.dataProgramare || new Date(p.dataProgramare) < now)
    .sort((a, b) => (b.dataProgramare ?? '').localeCompare(a.dataProgramare ?? ''));

  const sections = [
    ...(active.length ? [{ title: 'Programări active', count: active.length, isActive: true, data: active }] : []),
    ...(istoric.length ? [{ title: 'Istoric', count: istoric.length, isActive: false, data: istoric }] : []),
  ];

  const handleCancel = (id: number) =>
    Alert.alert('Anulează', 'Ești sigur că vrei să anulezi această programare?', [
      { text: 'Nu', style: 'cancel' },
      { text: 'Da', style: 'destructive', onPress: async () => {
        try { await cancelAppointment(id); load(); }
        catch { Alert.alert('Eroare', 'Nu s-a putut anula.'); }
      }},
    ]);

  const handleReschedule = (p: IProgramare) =>
    navigation.navigate('NouaProgramare', {
      rescheduleId: p.id,
      prefill: { locatieId: p.clinica?.locatie?.id, clinicaId: p.clinica?.id, medicId: p.medic?.id },
    });

  if (loading) return (
    <View style={{ flex: 1, backgroundColor: C.bg, justifyContent: 'center', alignItems: 'center' }}>
      <ActivityIndicator size="large" color={C.primary} />
    </View>
  );

  return (
    <SectionList
      sections={sections}
      keyExtractor={item => String(item.id)}
      style={{ backgroundColor: C.bg }}
      contentContainerStyle={styles.list}
      refreshControl={
        <RefreshControl refreshing={refreshing} onRefresh={() => { setRefreshing(true); load(); }} tintColor={C.primary} />
      }
      ListEmptyComponent={
        <View style={styles.empty}>
          <Ionicons name="calendar-outline" size={48} color={C.border} />
          <Text style={styles.emptyTitle}>Nicio programare înregistrată</Text>
          <Text style={styles.emptyDesc}>Apasă butonul de mai jos pentru prima programare.</Text>
          <TouchableOpacity style={styles.emptyBtn} onPress={() => navigation.navigate('NouaProgramare')}>
            <Text style={styles.emptyBtnText}>Programare nouă</Text>
          </TouchableOpacity>
        </View>
      }
      renderSectionHeader={({ section }) => (
        <View style={styles.sectionHeader}>
          <View style={[styles.sectionDot, { backgroundColor: section.isActive ? C.primary : C.text2 }]} />
          <Text style={styles.sectionTitle}>{section.title}</Text>
          <View style={[styles.sectionBadge, { backgroundColor: section.isActive ? C.primaryLight : C.border }]}>
            <Text style={[styles.sectionCount, { color: section.isActive ? C.primary : C.text2 }]}>{section.count}</Text>
          </View>
        </View>
      )}
      renderItem={({ item: p, section }) => (
        <ApptCard
          p={p} isActive={section.isActive}
          onCancel={() => handleCancel(p.id!)}
          onReschedule={() => handleReschedule(p)}
        />
      )}
    />
  );
}

function ApptCard({ p, isActive, onCancel, onReschedule }: {
  p: IProgramare; isActive: boolean; onCancel: () => void; onReschedule: () => void;
}) {
  const dt = p.dataProgramare ? dayjs(p.dataProgramare) : null;
  const medic = p.medic?.user
    ? `Dr. ${p.medic.user.lastName} ${p.medic.user.firstName}`.trim()
    : p.medic?.gradProfesional ? `Dr. ${p.medic.gradProfesional}` : '—';
  const col = statusColor(p.status);
  const activ = p.status === 'ACTIVA';

  return (
    <View style={[styles.card, !isActive && styles.cardMuted]}>
      <View style={[styles.accent, { backgroundColor: p.status === 'ANULATA' ? C.text2 : C.primary }]} />
      <View style={styles.dateCol}>
        {dt ? (
          <>
            <Text style={styles.dateDay}>{dt.format('D')}</Text>
            <Text style={styles.dateMon}>{LUNI[dt.month()]}</Text>
          </>
        ) : <Text style={styles.dateDay}>—</Text>}
      </View>
      <View style={styles.body}>
        <Text style={styles.medicName}>{medic}</Text>
        {p.medic?.sectie?.nume ? <Text style={styles.sub}>{p.medic.sectie.nume}</Text> : null}
        {p.clinica?.nume ? <Text style={styles.clinica}>{p.clinica.nume}</Text> : null}
        {p.observatii ? <Text style={styles.obs} numberOfLines={1}>{p.observatii}</Text> : null}
        <View style={styles.meta}>
          <View style={[styles.statusPill, { backgroundColor: col + '18' }]}>
            <Text style={[styles.statusText, { color: col }]}>{statusLabel(p.status)}</Text>
          </View>
          {dt && <Text style={styles.metaTime}>{dt.format('HH:mm')}</Text>}
        </View>
        {activ && isActive && (
          <View style={styles.actions}>
            <TouchableOpacity style={styles.actionBtn} onPress={onReschedule} activeOpacity={0.75}>
              <Text style={styles.actionBtnText}>Reprogramează</Text>
            </TouchableOpacity>
            <TouchableOpacity style={styles.actionBtn} onPress={onCancel} activeOpacity={0.75}>
              <Text style={styles.actionBtnText}>Anulează</Text>
            </TouchableOpacity>
          </View>
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  list: { paddingHorizontal: 20, paddingTop: 16, paddingBottom: 40 },

  sectionHeader: { flexDirection: 'row', alignItems: 'center', marginTop: 16, marginBottom: 10 },
  sectionDot: { width: 8, height: 8, borderRadius: 4, marginRight: 8 },
  sectionTitle: { fontSize: 12, fontWeight: '700', color: C.text2, textTransform: 'uppercase', letterSpacing: 0.8, flex: 1 },
  sectionBadge: { borderRadius: RADIUS.pill, paddingHorizontal: 8, paddingVertical: 3 },
  sectionCount: { fontSize: 12, fontWeight: '700' },

  card: {
    backgroundColor: C.white, borderRadius: RADIUS.md,
    flexDirection: 'row', marginBottom: 10,
    borderWidth: 1, borderColor: C.border, overflow: 'hidden',
  },
  cardMuted: { opacity: 0.65 },
  accent: { width: 4 },
  dateCol: { width: 52, alignItems: 'center', justifyContent: 'center', paddingVertical: 16 },
  dateDay: { fontSize: 22, fontWeight: '800', color: C.text },
  dateMon: { fontSize: 11, fontWeight: '600', color: C.text2, textTransform: 'uppercase' },

  body: { flex: 1, paddingVertical: 14, paddingRight: 14 },
  medicName: { fontSize: 14, fontWeight: '700', color: C.text, marginBottom: 2 },
  sub: { fontSize: 12, color: C.text2, marginBottom: 1 },
  clinica: { fontSize: 12, color: C.primary, fontWeight: '600', marginBottom: 8 },
  obs: { fontSize: 12, color: C.text2, fontStyle: 'italic', marginBottom: 4 },
  meta: { flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 12 },
  statusPill: { borderRadius: RADIUS.pill, paddingHorizontal: 8, paddingVertical: 3 },
  statusText: { fontSize: 11, fontWeight: '700' },
  metaTime: { fontSize: 12, fontWeight: '600', color: C.text2 },
  actions: { flexDirection: 'row', gap: 8 },
  actionBtn: {
    flex: 1, borderRadius: RADIUS.sm, borderWidth: 1, borderColor: C.border,
    backgroundColor: C.bg, paddingVertical: 9, alignItems: 'center',
  },
  actionBtnText: { fontSize: 12, fontWeight: '700', color: C.text },

  empty: { alignItems: 'center', paddingTop: 60, gap: 10, paddingHorizontal: 32 },
  emptyTitle: { fontSize: 17, fontWeight: '700', color: C.text },
  emptyDesc: { fontSize: 14, color: C.text2, textAlign: 'center' },
  emptyBtn: { backgroundColor: C.primary, borderRadius: RADIUS.md, paddingHorizontal: 28, paddingVertical: 13, marginTop: 8 },
  emptyBtnText: { color: C.white, fontSize: 15, fontWeight: '700' },
});
