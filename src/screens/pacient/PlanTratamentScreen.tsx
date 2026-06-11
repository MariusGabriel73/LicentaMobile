import React, { useCallback, useEffect, useState } from 'react';
import {
  View, Text, TouchableOpacity, StyleSheet,
  ActivityIndicator, RefreshControl, FlatList, Alert,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import dayjs from 'dayjs';
import 'dayjs/locale/ro';
import { getMedicationDoses, confirmMedicationDose, type IMedicationDose } from '../../api/entities';
import { useAuth } from '../../context/AuthContext';
import { C, RADIUS, SHADOW } from '../../theme';

dayjs.locale('ro');

type Section = { title: string; isToday: boolean; data: IMedicationDose[] };

function groupByDay(doses: IMedicationDose[]): Section[] {
  const map = new Map<string, IMedicationDose[]>();
  for (const d of doses) {
    const key = dayjs(d.oraPlanificata).format('YYYY-MM-DD');
    if (!map.has(key)) map.set(key, []);
    map.get(key)!.push(d);
  }
  const today = dayjs().format('YYYY-MM-DD');
  return Array.from(map.entries())
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([key, data]) => ({
      title: key === today ? 'Azi' : dayjs(key).format('D MMMM YYYY'),
      isToday: key === today,
      data: data.sort((a, b) => a.oraPlanificata.localeCompare(b.oraPlanificata)),
    }));
}

export default function PlanTratamentScreen() {
  const { pacient } = useAuth();
  const [doses, setDoses] = useState<IMedicationDose[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [confirming, setConfirming] = useState<number | null>(null);

  const load = useCallback(async () => {
    if (!pacient?.id) return;
    try { setDoses(await getMedicationDoses(pacient.id)); }
    catch {} finally { setLoading(false); setRefreshing(false); }
  }, [pacient?.id]);

  useEffect(() => { load(); }, [pacient?.id]);

  const handleConfirm = async (dose: IMedicationDose) => {
    setConfirming(dose.id);
    try {
      await confirmMedicationDose(dose.id);
      setDoses(prev => prev.map(d => d.id === dose.id ? { ...d, status: 'TAKEN' } : d));
    } catch {
      Alert.alert('Eroare', 'Nu s-a putut confirma. Încearcă din nou.');
    } finally {
      setConfirming(null);
    }
  };

  if (loading) return (
    <View style={{ flex: 1, backgroundColor: C.bg, justifyContent: 'center', alignItems: 'center' }}>
      <ActivityIndicator size="large" color={C.primary} />
    </View>
  );

  const sections = groupByDay(doses);
  const todayDoses = doses.filter(d => dayjs(d.oraPlanificata).isSame(dayjs(), 'day'));
  const takenToday = todayDoses.filter(d => d.status === 'TAKEN').length;
  const totalAll = doses.length;
  const takenAll = doses.filter(d => d.status === 'TAKEN').length;

  return (
    <FlatList
      data={sections}
      keyExtractor={s => s.title}
      style={{ backgroundColor: C.bg }}
      contentContainerStyle={styles.list}
      refreshControl={
        <RefreshControl refreshing={refreshing} onRefresh={() => { setRefreshing(true); load(); }} tintColor={C.primary} />
      }
      ListHeaderComponent={
        totalAll > 0 ? (
          <View style={styles.progressCard}>
            <View style={styles.progressRow}>
              <View style={styles.progressIcon}>
                <Ionicons name="medical" size={18} color={C.primary} />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={styles.progressTitle}>Progres tratament</Text>
                <Text style={styles.progressSub}>
                  {takenAll} din {totalAll} doze administrate
                </Text>
              </View>
              <Text style={styles.progressPct}>
                {Math.round((takenAll / totalAll) * 100)}%
              </Text>
            </View>
            <View style={styles.progressBarBg}>
              <View style={[styles.progressBarFill, { width: `${(takenAll / totalAll) * 100}%` as any }]} />
            </View>
            {todayDoses.length > 0 && (
              <Text style={styles.progressToday}>
                Azi: {takenToday}/{todayDoses.length} doze
              </Text>
            )}
          </View>
        ) : null
      }
      ListEmptyComponent={
        <View style={styles.empty}>
          <Ionicons name="medkit-outline" size={52} color={C.border} />
          <Text style={styles.emptyTitle}>Niciun plan de tratament</Text>
          <Text style={styles.emptyDesc}>Dozele prescrise de medic vor apărea aici.</Text>
        </View>
      }
      renderItem={({ item: section }) => (
        <View style={styles.section}>
          <View style={styles.sectionHeader}>
            <Text style={[styles.sectionTitle, section.isToday && styles.sectionTitleToday]}>
              {section.title}
            </Text>
            {section.isToday && (
              <View style={styles.todayBadge}>
                <Text style={styles.todayBadgeText}>Astăzi</Text>
              </View>
            )}
          </View>
          {section.data.map(dose => (
            <DoseCard
              key={dose.id}
              dose={dose}
              confirming={confirming === dose.id}
              onConfirm={() => handleConfirm(dose)}
            />
          ))}
        </View>
      )}
    />
  );
}

function DoseCard({
  dose, confirming, onConfirm,
}: {
  dose: IMedicationDose;
  confirming: boolean;
  onConfirm: () => void;
}) {
  const taken = dose.status === 'TAKEN';
  const missed = dose.status === 'MISSED';
  const time = dayjs(dose.oraPlanificata).format('HH:mm');
  const confirmedAt = dose.oraConfirmata ? dayjs(dose.oraConfirmata).format('HH:mm') : null;

  const accentColor = taken ? C.green : missed ? C.red : C.orange;

  return (
    <View style={[styles.card, taken && styles.cardTaken]}>
      <View style={[styles.cardAccent, { backgroundColor: accentColor }]} />

      <View style={styles.cardTimeCol}>
        <Ionicons
          name={taken ? 'checkmark-circle' : missed ? 'close-circle' : 'time-outline'}
          size={22}
          color={accentColor}
        />
        <Text style={[styles.cardTime, { color: accentColor }]}>{time}</Text>
      </View>

      <View style={styles.cardBody}>
        <Text style={[styles.cardMed, taken && styles.cardMedTaken]} numberOfLines={2}>
          {dose.medicament}
        </Text>
        {taken && confirmedAt && (
          <Text style={styles.cardConfirmed}>Luat la {confirmedAt}</Text>
        )}
        {missed && (
          <Text style={styles.cardMissed}>Doză omisă</Text>
        )}
      </View>

      {!taken && !missed && (
        <TouchableOpacity
          style={styles.confirmBtn}
          onPress={onConfirm}
          disabled={confirming}
          activeOpacity={0.75}
        >
          {confirming ? (
            <ActivityIndicator size="small" color={C.white} />
          ) : (
            <>
              <Ionicons name="checkmark" size={14} color={C.white} />
              <Text style={styles.confirmText}>Am luat</Text>
            </>
          )}
        </TouchableOpacity>
      )}

      {taken && (
        <View style={styles.takenBadge}>
          <Ionicons name="checkmark-circle" size={18} color={C.green} />
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  list: { paddingHorizontal: 20, paddingTop: 16, paddingBottom: 40 },

  progressCard: {
    backgroundColor: C.white, borderRadius: RADIUS.md,
    borderWidth: 1, borderColor: C.border,
    padding: 16, marginBottom: 20, ...SHADOW.card,
  },
  progressRow: { flexDirection: 'row', alignItems: 'center', marginBottom: 12, gap: 10 },
  progressIcon: {
    width: 36, height: 36, borderRadius: 10, backgroundColor: C.primaryLight,
    alignItems: 'center', justifyContent: 'center',
  },
  progressTitle: { fontSize: 14, fontWeight: '700', color: C.text },
  progressSub: { fontSize: 12, color: C.text2, marginTop: 1 },
  progressPct: { fontSize: 22, fontWeight: '800', color: C.primary },
  progressBarBg: {
    height: 8, backgroundColor: C.border, borderRadius: RADIUS.pill, overflow: 'hidden',
  },
  progressBarFill: { height: 8, backgroundColor: C.green, borderRadius: RADIUS.pill },
  progressToday: { fontSize: 12, color: C.text2, marginTop: 8, textAlign: 'right' },

  section: { marginBottom: 20 },
  sectionHeader: { flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 10 },
  sectionTitle: { fontSize: 15, fontWeight: '700', color: C.text },
  sectionTitleToday: { color: C.primary },
  todayBadge: {
    backgroundColor: C.primaryLight, borderRadius: RADIUS.pill,
    paddingHorizontal: 8, paddingVertical: 2,
  },
  todayBadgeText: { fontSize: 11, fontWeight: '700', color: C.primary },

  card: {
    backgroundColor: C.white, borderRadius: RADIUS.md,
    flexDirection: 'row', alignItems: 'center',
    marginBottom: 8, borderWidth: 1, borderColor: C.border,
    overflow: 'hidden', ...SHADOW.card,
  },
  cardTaken: { opacity: 0.65 },
  cardAccent: { width: 4, alignSelf: 'stretch' },
  cardTimeCol: { width: 60, alignItems: 'center', paddingVertical: 14, gap: 2 },
  cardTime: { fontSize: 12, fontWeight: '700' },
  cardBody: { flex: 1, paddingVertical: 14, paddingRight: 8 },
  cardMed: { fontSize: 14, fontWeight: '700', color: C.text, lineHeight: 19 },
  cardMedTaken: { textDecorationLine: 'line-through', color: C.text2 },
  cardConfirmed: { fontSize: 11, color: C.green, fontWeight: '600', marginTop: 2 },
  cardMissed: { fontSize: 11, color: C.red, fontWeight: '600', marginTop: 2 },

  confirmBtn: {
    flexDirection: 'row', alignItems: 'center', gap: 4,
    backgroundColor: C.primary, borderRadius: RADIUS.sm,
    paddingHorizontal: 12, paddingVertical: 8, marginRight: 12,
  },
  confirmText: { fontSize: 12, fontWeight: '700', color: C.white },

  takenBadge: { marginRight: 14 },

  empty: { alignItems: 'center', paddingTop: 60, gap: 12, paddingHorizontal: 32 },
  emptyTitle: { fontSize: 17, fontWeight: '700', color: C.text },
  emptyDesc: { fontSize: 14, color: C.text2, textAlign: 'center', lineHeight: 20 },
});