import React, { useCallback, useEffect, useState } from 'react';
import { View, Text, TouchableOpacity, StyleSheet, ScrollView, ActivityIndicator, RefreshControl, Alert } from 'react-native';
import { getProgramariMedicZi, getProgramariMedicPerioad } from '../../api/entities';
import client from '../../api/client';
import { StatusBadge } from '../../components/StatusBadge';
import { useAuth } from '../../context/AuthContext';
import type { IProgramare } from '../../types';

const ZILE = ['D', 'L', 'M', 'M', 'J', 'V', 'S'];
const LUNI = ['Ian', 'Feb', 'Mar', 'Apr', 'Mai', 'Iun', 'Iul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

function getWeekDays(baseDate: Date): Date[] {
  const days: Date[] = [];
  const start = new Date(baseDate);
  start.setDate(start.getDate() - start.getDay() + 1); // Luni
  for (let i = 0; i < 7; i++) {
    const d = new Date(start);
    d.setDate(start.getDate() + i);
    days.push(d);
  }
  return days;
}

export default function MedicAgendaScreen() {
  const { medic } = useAuth();
  const [selectedDate, setSelectedDate] = useState(new Date());
  const [weekDays, setWeekDays] = useState<Date[]>(getWeekDays(new Date()));
  const [appointments, setAppointments] = useState<IProgramare[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const load = useCallback(async (date: Date) => {
    if (!medic?.id) return;
    const start = new Date(date);
    start.setHours(0, 0, 0, 0);
    const end = new Date(date);
    end.setHours(23, 59, 59, 999);
    try {
      const data = await getProgramariMedicZi(medic.id, start.toISOString(), end.toISOString());
      setAppointments(data);
    } catch { }
    finally { setLoading(false); setRefreshing(false); }
  }, [medic?.id]);

  useEffect(() => { load(selectedDate); }, [medic, selectedDate]);

  const selectDay = (day: Date) => {
    setSelectedDate(day);
    setWeekDays(getWeekDays(day));
    setLoading(true);
    load(day);
  };

  const prevWeek = () => {
    const prev = new Date(weekDays[0]);
    prev.setDate(prev.getDate() - 7);
    setWeekDays(getWeekDays(prev));
    selectDay(prev);
  };

  const nextWeek = () => {
    const next = new Date(weekDays[6]);
    next.setDate(next.getDate() + 1);
    setWeekDays(getWeekDays(next));
    selectDay(next);
  };

  const finalizeaza = async (id: number) => {
    try {
      await client.patch(`/api/programares/${id}`, { id, status: 'FINALIZATA' }, {
        headers: { 'Content-Type': 'application/merge-patch+json' },
      });
      load(selectedDate);
    } catch { Alert.alert('Eroare', 'Nu s-a putut finaliza.'); }
  };

  const isToday = (d: Date) => {
    const now = new Date();
    return d.toDateString() === now.toDateString();
  };

  const isSelected = (d: Date) => d.toDateString() === selectedDate.toDateString();

  return (
    <View style={styles.container}>
      {/* Calendar săptămânal */}
      <View style={styles.calHeader}>
        <TouchableOpacity onPress={prevWeek} style={styles.navBtn}>
          <Text style={styles.navText}>‹</Text>
        </TouchableOpacity>
        <Text style={styles.monthLabel}>
          {LUNI[weekDays[0]?.getMonth()]} {weekDays[0]?.getFullYear()}
        </Text>
        <TouchableOpacity onPress={nextWeek} style={styles.navBtn}>
          <Text style={styles.navText}>›</Text>
        </TouchableOpacity>
      </View>
      <View style={styles.weekRow}>
        {weekDays.map((day, i) => (
          <TouchableOpacity key={i} style={[styles.dayCell, isSelected(day) && styles.dayCellSelected]} onPress={() => selectDay(day)}>
            <Text style={[styles.dayLabel, isSelected(day) && styles.dayLabelSelected]}>{ZILE[day.getDay()]}</Text>
            <Text style={[styles.dayNum, isSelected(day) && styles.dayNumSelected, isToday(day) && styles.dayNumToday]}>
              {day.getDate()}
            </Text>
          </TouchableOpacity>
        ))}
      </View>

      {/* Titlu zi */}
      <Text style={styles.dayTitle}>
        {selectedDate.toLocaleDateString('ro-RO', { weekday: 'long', day: 'numeric', month: 'long' })}
        {' — '}{appointments.length} programăr{appointments.length === 1 ? 'e' : 'i'}
      </Text>

      {/* Lista programărilor */}
      {loading
        ? <ActivityIndicator style={{ flex: 1 }} size="large" color="#3498db" />
        : (
          <ScrollView
            style={{ flex: 1 }}
            refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => { setRefreshing(true); load(selectedDate); }} />}
          >
            {appointments.length === 0
              ? <Text style={styles.empty}>Nicio programare în această zi.</Text>
              : appointments
                .sort((a, b) => (a.dataProgramare ?? '').localeCompare(b.dataProgramare ?? ''))
                .map(p => (
                  <View key={p.id} style={styles.card}>
                    <View style={styles.timeCol}>
                      <Text style={styles.time}>
                        {p.dataProgramare ? new Date(p.dataProgramare).toLocaleTimeString('ro-RO', { hour: '2-digit', minute: '2-digit' }) : '—'}
                      </Text>
                    </View>
                    <View style={styles.cardBody}>
                      <Text style={styles.patientName}>
                        {p.pacient?.user
                          ? `${p.pacient.user.lastName} ${p.pacient.user.firstName}`
                          : `CNP: ${p.pacient?.cnp ?? '—'}`}
                      </Text>
                      {p.clinica && <Text style={styles.clinicaText}>{p.clinica.nume}</Text>}
                      {p.observatii ? <Text style={styles.obs}>{p.observatii}</Text> : null}
                      <View style={styles.footer}>
                        <StatusBadge status={p.status} />
                        {p.status === 'ACTIVA' && (
                          <TouchableOpacity onPress={() => finalizeaza(p.id!)} style={styles.finalBtn}>
                            <Text style={styles.finalText}>Finalizează</Text>
                          </TouchableOpacity>
                        )}
                      </View>
                    </View>
                  </View>
                ))
            }
            <View style={{ height: 32 }} />
          </ScrollView>
        )
      }
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#f5f5f5' },
  calHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 20, paddingTop: 16, paddingBottom: 8, backgroundColor: '#fff' },
  monthLabel: { fontSize: 16, fontWeight: '700', color: '#1e293b' },
  navBtn: { padding: 8 },
  navText: { fontSize: 22, color: '#3498db', fontWeight: '700' },
  weekRow: { flexDirection: 'row', backgroundColor: '#fff', paddingHorizontal: 8, paddingBottom: 12, borderBottomWidth: 1, borderBottomColor: '#e5e7eb' },
  dayCell: { flex: 1, alignItems: 'center', paddingVertical: 6, borderRadius: 10 },
  dayCellSelected: { backgroundColor: '#3498db' },
  dayLabel: { fontSize: 11, color: '#94a3b8', fontWeight: '600', marginBottom: 4 },
  dayLabelSelected: { color: '#fff' },
  dayNum: { fontSize: 15, fontWeight: '700', color: '#1e293b' },
  dayNumSelected: { color: '#fff' },
  dayNumToday: { color: '#3498db' },
  dayTitle: { fontSize: 13, fontWeight: '600', color: '#64748b', paddingHorizontal: 16, paddingVertical: 10 },
  empty: { textAlign: 'center', color: '#aaa', fontSize: 14, marginTop: 40 },
  card: {
    backgroundColor: '#fff', flexDirection: 'row', marginHorizontal: 16, marginBottom: 10,
    borderRadius: 12, overflow: 'hidden',
    shadowColor: '#000', shadowOpacity: 0.06, shadowRadius: 4, shadowOffset: { width: 0, height: 2 },
  },
  timeCol: { width: 58, backgroundColor: '#f8fafc', alignItems: 'center', justifyContent: 'center', borderRightWidth: 1, borderRightColor: '#e5e7eb' },
  time: { fontSize: 13, fontWeight: '800', color: '#3498db' },
  cardBody: { flex: 1, padding: 12 },
  patientName: { fontSize: 15, fontWeight: '700', color: '#1e293b' },
  clinicaText: { fontSize: 12, color: '#64748b', marginTop: 2 },
  obs: { fontSize: 12, color: '#94a3b8', marginTop: 4, fontStyle: 'italic' },
  footer: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: 8 },
  finalBtn: { paddingHorizontal: 10, paddingVertical: 4, backgroundColor: '#d1fae5', borderRadius: 8 },
  finalText: { color: '#065f46', fontWeight: '700', fontSize: 12 },
});
