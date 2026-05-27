import React, { useCallback, useEffect, useLayoutEffect, useState } from 'react';
import {
  View, Text, TouchableOpacity, StyleSheet, ScrollView,
  ActivityIndicator, RefreshControl, Alert,
} from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { Ionicons } from '@expo/vector-icons';
import dayjs from 'dayjs';
import 'dayjs/locale/ro';
import { getProgramariPacient, cancelAppointment } from '../../api/entities';
import { useAuth } from '../../context/AuthContext';
import { C, RADIUS, SHADOW } from '../../theme';
import type { IProgramare } from '../../types';

dayjs.locale('ro');

const ZILE = ['D', 'L', 'M', 'M', 'J', 'V', 'S'];
const LUNI = ['Ian','Feb','Mar','Apr','Mai','Iun','Iul','Aug','Sep','Oct','Nov','Dec'];
const LUNI_FULL = ['Ianuarie','Februarie','Martie','Aprilie','Mai','Iunie','Iulie','August','Septembrie','Octombrie','Noiembrie','Decembrie'];

function getWeekDays(base: Date): Date[] {
  const mon = new Date(base);
  mon.setDate(mon.getDate() - ((mon.getDay() + 6) % 7));
  return Array.from({ length: 7 }, (_, i) => {
    const d = new Date(mon);
    d.setDate(mon.getDate() + i);
    return d;
  });
}

function statusColor(status?: string) {
  if (status === 'ACTIVA') return C.primary;
  if (status === 'FINALIZATA') return C.green;
  return C.text2;
}

function statusLabel(status?: string) {
  if (status === 'ACTIVA') return 'Activă';
  if (status === 'FINALIZATA') return 'Finalizată';
  if (status === 'ANULATA') return 'Anulată';
  return status ?? '';
}

export default function PacientHomeScreen() {
  const { pacient, account } = useAuth();
  const navigation = useNavigation<any>();
  const [weekDays, setWeekDays] = useState(getWeekDays(new Date()));
  const [selectedDate, setSelectedDate] = useState(new Date());
  const [programari, setProgramari] = useState<IProgramare[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const prenume = account?.firstName ?? account?.login ?? 'Pacient';

  useLayoutEffect(() => {
    navigation.setOptions({
      headerRight: () => (
        <TouchableOpacity
          onPress={() => navigation.navigate('NouaProgramare')}
          hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
          style={{ marginRight: 4 }}
        >
          <Ionicons name="add-circle" size={28} color={C.primary} />
        </TouchableOpacity>
      ),
    });
  }, [navigation]);

  const load = useCallback(async () => {
    if (!pacient?.id) return;
    try { setProgramari(await getProgramariPacient(pacient.id)); }
    catch {} finally { setLoading(false); setRefreshing(false); }
  }, [pacient?.id]);

  useEffect(() => { load(); }, [pacient?.id]);

  const daysWithAppt = new Set(
    programari.filter(p => p.status === 'ACTIVA' && p.dataProgramare)
      .map(p => new Date(p.dataProgramare!).toDateString())
  );

  const ziAppts = programari
    .filter(p => p.dataProgramare && new Date(p.dataProgramare).toDateString() === selectedDate.toDateString())
    .sort((a, b) => (a.dataProgramare ?? '').localeCompare(b.dataProgramare ?? ''));

  const handleCancel = (id: number) =>
    Alert.alert('Anulează', 'Ești sigur că vrei să anulezi programarea?', [
      { text: 'Nu', style: 'cancel' },
      { text: 'Da', style: 'destructive', onPress: async () => {
        try { await cancelAppointment(id); load(); }
        catch { Alert.alert('Eroare', 'Nu s-a putut anula.'); }
      }},
    ]);

  if (loading) return (
    <View style={{ flex: 1, backgroundColor: C.bg, justifyContent: 'center', alignItems: 'center' }}>
      <ActivityIndicator size="large" color={C.primary} />
    </View>
  );

  const today = dayjs();

  return (
    <ScrollView
      style={styles.root}
      contentContainerStyle={styles.content}
      showsVerticalScrollIndicator={false}
      refreshControl={
        <RefreshControl refreshing={refreshing} onRefresh={() => { setRefreshing(true); load(); }} tintColor={C.primary} />
      }
    >
      {/* ── Greeting ── */}
      <View style={styles.greeting}>
        <View>
          <Text style={styles.greetingLabel}>Bună ziua,</Text>
          <Text style={styles.greetingName}>{prenume}</Text>
        </View>
        <View style={styles.avatar}>
          <Text style={styles.avatarLetter}>{prenume[0]?.toUpperCase()}</Text>
        </View>
      </View>

      <Text style={styles.dateChip}>
        {today.format('dddd, D MMMM YYYY').replace(/^\w/, c => c.toUpperCase())}
      </Text>

      {/* ── Calendar ── */}
      <View style={styles.calBox}>
        <View style={styles.calHeader}>
          <TouchableOpacity
            onPress={() => {
              const prev = new Date(weekDays[0]); prev.setDate(prev.getDate() - 7);
              const d = getWeekDays(prev); setWeekDays(d); setSelectedDate(d[0]);
            }}
            hitSlop={{ top: 12, bottom: 12, left: 12, right: 12 }}
          >
            <Ionicons name="chevron-back" size={20} color={C.primary} />
          </TouchableOpacity>
          <Text style={styles.monthLabel}>
            {LUNI_FULL[weekDays[3]?.getMonth()]} {weekDays[3]?.getFullYear()}
          </Text>
          <TouchableOpacity
            onPress={() => {
              const next = new Date(weekDays[6]); next.setDate(next.getDate() + 1);
              const d = getWeekDays(next); setWeekDays(d); setSelectedDate(d[0]);
            }}
            hitSlop={{ top: 12, bottom: 12, left: 12, right: 12 }}
          >
            <Ionicons name="chevron-forward" size={20} color={C.primary} />
          </TouchableOpacity>
        </View>

        <View style={styles.week}>
          {weekDays.map((day, i) => {
            const sel = day.toDateString() === selectedDate.toDateString();
            const tod = day.toDateString() === new Date().toDateString();
            const dot = daysWithAppt.has(day.toDateString());
            return (
              <TouchableOpacity
                key={i} style={[styles.dayCell, sel && styles.daySel, !sel && tod && styles.dayTod]}
                onPress={() => setSelectedDate(day)} activeOpacity={0.7}
              >
                <Text style={[styles.dayName, sel && styles.dayNameSel, !sel && tod && styles.dayNameTod]}>
                  {ZILE[day.getDay()]}
                </Text>
                <Text style={[styles.dayNum, sel && styles.dayNumSel, !sel && tod && styles.dayNumTod]}>
                  {day.getDate()}
                </Text>
                <View style={[styles.dot, dot && (sel ? styles.dotSel : styles.dotVis)]} />
              </TouchableOpacity>
            );
          })}
        </View>
      </View>

      {/* ── Ziua selectată ── */}
      <View style={styles.sectionRow}>
        <Text style={styles.sectionLabel}>
          {dayjs(selectedDate).format('D MMMM').replace(/^\w/, c => c.toUpperCase())}
        </Text>
        {ziAppts.length > 0 && (
          <View style={styles.countBadge}>
            <Text style={styles.countText}>{ziAppts.length}</Text>
          </View>
        )}
      </View>

      {ziAppts.length === 0 ? (
        <View style={styles.emptyCard}>
          <Ionicons name="calendar-outline" size={32} color={C.border} />
          <Text style={styles.emptyText}>Nicio programare în această zi</Text>
        </View>
      ) : (
        ziAppts.map(p => (
          <ApptCard
            key={p.id}
            p={p}
            onCancel={() => handleCancel(p.id!)}
            onReschedule={() => navigation.navigate('NouaProgramare', {
              rescheduleId: p.id,
              prefill: { locatieId: p.clinica?.locatie?.id, clinicaId: p.clinica?.id, medicId: p.medic?.id },
            })}
          />
        ))
      )}

      <View style={{ height: 32 }} />
    </ScrollView>
  );
}

function ApptCard({ p, onCancel, onReschedule }: {
  p: IProgramare; onCancel: () => void; onReschedule: () => void;
}) {
  const dt = p.dataProgramare ? dayjs(p.dataProgramare) : null;
  const medic = p.medic?.user
    ? `Dr. ${p.medic.user.lastName} ${p.medic.user.firstName}`.trim()
    : p.medic?.gradProfesional ? `Dr. ${p.medic.gradProfesional}` : '—';
  const activ = p.status === 'ACTIVA';
  const col = statusColor(p.status);

  return (
    <View style={styles.apptCard}>
      <View style={[styles.apptAccent, { backgroundColor: col }]} />
      <View style={styles.apptLeft}>
        {dt && (
          <View style={styles.apptDate}>
            <Text style={styles.apptDay}>{dt.format('D')}</Text>
            <Text style={styles.apptMon}>{LUNI[dt.month()]}</Text>
          </View>
        )}
      </View>
      <View style={styles.apptBody}>
        <Text style={styles.apptMedic}>{medic}</Text>
        {p.medic?.sectie?.nume ? <Text style={styles.apptSub}>{p.medic.sectie.nume}</Text> : null}
        {p.clinica?.nume ? <Text style={styles.apptClinica}>{p.clinica.nume}</Text> : null}
        <View style={styles.apptMeta}>
          <View style={[styles.statusPill, { backgroundColor: col + '18' }]}>
            <Text style={[styles.statusText, { color: col }]}>{statusLabel(p.status)}</Text>
          </View>
          {dt && <Text style={styles.apptTime}>{dt.format('HH:mm')}</Text>}
        </View>
        {activ && (
          <View style={styles.apptActions}>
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
  root: { flex: 1, backgroundColor: C.bg },
  content: { paddingHorizontal: 20, paddingTop: 20 },

  greeting: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 4 },
  greetingLabel: { fontSize: 14, color: C.text2, marginBottom: 2 },
  greetingName: { fontSize: 26, fontWeight: '800', color: C.text, letterSpacing: -0.5 },
  avatar: {
    width: 46, height: 46, borderRadius: 23,
    backgroundColor: C.primary, alignItems: 'center', justifyContent: 'center',
  },
  avatarLetter: { fontSize: 20, fontWeight: '800', color: C.white },
  dateChip: { fontSize: 13, color: C.text2, marginBottom: 24, textTransform: 'capitalize' },

  calBox: {
    backgroundColor: C.white, borderRadius: RADIUS.lg,
    paddingVertical: 16, paddingHorizontal: 12,
    marginBottom: 24, borderWidth: 1, borderColor: C.border,
  },
  calHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 4, marginBottom: 14 },
  monthLabel: { fontSize: 15, fontWeight: '700', color: C.text },
  week: { flexDirection: 'row' },
  dayCell: { flex: 1, alignItems: 'center', paddingVertical: 8, borderRadius: RADIUS.sm, marginHorizontal: 1 },
  daySel: { backgroundColor: C.primary },
  dayTod: { backgroundColor: C.primaryLight },
  dayName: { fontSize: 10, fontWeight: '700', color: C.text2, marginBottom: 5, textTransform: 'uppercase' },
  dayNameSel: { color: 'rgba(255,255,255,0.75)' },
  dayNameTod: { color: C.primary },
  dayNum: { fontSize: 15, fontWeight: '700', color: C.text },
  dayNumSel: { color: C.white },
  dayNumTod: { color: C.primary },
  dot: { width: 5, height: 5, borderRadius: 3, marginTop: 5, backgroundColor: 'transparent' },
  dotVis: { backgroundColor: C.primary },
  dotSel: { backgroundColor: 'rgba(255,255,255,0.7)' },

  sectionRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 12 },
  sectionLabel: { fontSize: 17, fontWeight: '700', color: C.text },
  countBadge: { backgroundColor: C.primaryLight, borderRadius: RADIUS.pill, paddingHorizontal: 10, paddingVertical: 3 },
  countText: { fontSize: 13, fontWeight: '700', color: C.primary },
  link: { fontSize: 13, fontWeight: '600', color: C.primary },

  emptyCard: {
    backgroundColor: C.white, borderRadius: RADIUS.md,
    padding: 28, alignItems: 'center', gap: 10,
    borderWidth: 1, borderColor: C.border, marginBottom: 16,
  },
  emptyText: { fontSize: 14, color: C.text2 },
  emptyBtn: { marginTop: 4, backgroundColor: C.primaryLight, borderRadius: RADIUS.pill, paddingHorizontal: 18, paddingVertical: 8 },
  emptyBtnText: { color: C.primary, fontWeight: '700', fontSize: 13 },

  apptCard: {
    backgroundColor: C.white, borderRadius: RADIUS.md,
    flexDirection: 'row', marginBottom: 10,
    borderWidth: 1, borderColor: C.border, overflow: 'hidden',
  },
  apptAccent: { width: 4 },
  apptLeft: { width: 52, alignItems: 'center', justifyContent: 'center', paddingVertical: 16 },
  apptDate: { alignItems: 'center' },
  apptDay: { fontSize: 22, fontWeight: '800', color: C.text },
  apptMon: { fontSize: 11, fontWeight: '600', color: C.text2, textTransform: 'uppercase' },
  apptBody: { flex: 1, paddingVertical: 14, paddingRight: 14 },
  apptMedic: { fontSize: 14, fontWeight: '700', color: C.text, marginBottom: 2 },
  apptSub: { fontSize: 12, color: C.text2, marginBottom: 1 },
  apptClinica: { fontSize: 12, color: C.primary, fontWeight: '600', marginBottom: 8 },
  apptMeta: { flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 12 },
  statusPill: { borderRadius: RADIUS.pill, paddingHorizontal: 8, paddingVertical: 3 },
  statusText: { fontSize: 11, fontWeight: '700' },
  apptTime: { fontSize: 12, fontWeight: '600', color: C.text2 },
  apptActions: { flexDirection: 'row', gap: 8 },
  actionBtn: {
    flex: 1, borderRadius: RADIUS.sm, borderWidth: 1, borderColor: C.border,
    backgroundColor: C.bg, paddingVertical: 9, alignItems: 'center',
  },
  actionBtnText: { fontSize: 12, fontWeight: '700', color: C.text },

});
