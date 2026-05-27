import React, { useCallback, useEffect, useState } from 'react';
import {
  View, Text, TouchableOpacity, StyleSheet,
  ActivityIndicator, RefreshControl, FlatList,
} from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { Ionicons } from '@expo/vector-icons';
import dayjs from 'dayjs';
import 'dayjs/locale/ro';
import { getMyAnalize } from '../api/entities';
import { C, RADIUS } from '../theme';
import type { IRezultatAnaliza } from '../types';

dayjs.locale('ro');

export interface IDosarAnaliza {
  dateKey: string;        // 'YYYY-MM-DD'
  label: string;          // 'D MMMM YYYY'
  analize: IRezultatAnaliza[];
  hasAnormal: boolean;
}

function groupByDate(list: IRezultatAnaliza[]): IDosarAnaliza[] {
  const map = new Map<string, IRezultatAnaliza[]>();
  for (const a of list) {
    const key = a.dataUpload ? dayjs(a.dataUpload).format('YYYY-MM-DD') : 'necunoscut';
    if (!map.has(key)) map.set(key, []);
    map.get(key)!.push(a);
  }
  return Array.from(map.entries())
    .sort(([a], [b]) => b.localeCompare(a))
    .map(([key, analize]) => ({
      dateKey: key,
      label: key === 'necunoscut' ? 'Dată necunoscută' : dayjs(key).format('D MMMM YYYY'),
      analize,
      hasAnormal: analize.some(a => a.stare === 'ANORMAL'),
    }));
}

function stareColor(s?: string) {
  if (s === 'NORMAL') return C.green;
  if (s === 'ANORMAL') return C.red;
  if (s === 'LIMITA') return C.orange;
  return C.text2;
}

export default function AnalizeMedicaleScreen() {
  const navigation = useNavigation<any>();
  const [analize, setAnalize] = useState<IRezultatAnaliza[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const load = useCallback(async () => {
    try { setAnalize(await getMyAnalize()); }
    catch {} finally { setLoading(false); setRefreshing(false); }
  }, []);

  useEffect(() => { load(); }, []);

  const dosare = groupByDate(analize);

  if (loading) return (
    <View style={{ flex: 1, backgroundColor: C.bg, justifyContent: 'center', alignItems: 'center' }}>
      <ActivityIndicator size="large" color={C.primary} />
    </View>
  );

  return (
    <FlatList
      data={dosare}
      keyExtractor={d => d.dateKey}
      style={{ backgroundColor: C.bg }}
      contentContainerStyle={styles.list}
      refreshControl={
        <RefreshControl refreshing={refreshing} onRefresh={() => { setRefreshing(true); load(); }} tintColor={C.primary} />
      }
      ListEmptyComponent={
        <View style={styles.empty}>
          <Ionicons name="flask-outline" size={52} color={C.border} />
          <Text style={styles.emptyTitle}>Nicio analiză înregistrată</Text>
          <Text style={styles.emptyDesc}>Rezultatele analizelor tale vor apărea aici.</Text>
        </View>
      }
      renderItem={({ item: d }) => (
        <TouchableOpacity
          style={styles.card}
          activeOpacity={0.75}
          onPress={() => navigation.navigate('DosarAnalize', { dosar: d })}
        >
          <View style={styles.iconBox}>
            <Ionicons name="folder-open-outline" size={24} color={C.primary} />
          </View>
          <View style={styles.cardBody}>
            <Text style={styles.cardDate}>{d.label}</Text>
            <Text style={styles.cardCount}>{d.analize.length} {d.analize.length === 1 ? 'analiză' : 'analize'}</Text>
            <View style={styles.pills}>
              {(['NORMAL', 'ANORMAL', 'LIMITA'] as const).map(st => {
                const cnt = d.analize.filter(a => a.stare === st).length;
                if (!cnt) return null;
                return (
                  <View key={st} style={styles.pill}>
                    <Text style={styles.pillText}>
                      {cnt} {st === 'NORMAL' ? 'normale' : st === 'ANORMAL' ? 'anormale' : 'la limită'}
                    </Text>
                  </View>
                );
              })}
            </View>
          </View>
          <Ionicons name="chevron-forward" size={18} color={C.text2} style={{ alignSelf: 'center', marginRight: 4 }} />
        </TouchableOpacity>
      )}
    />
  );
}

const styles = StyleSheet.create({
  list: { paddingHorizontal: 20, paddingTop: 16, paddingBottom: 40 },

  empty: { alignItems: 'center', paddingTop: 60, gap: 12, paddingHorizontal: 32 },
  emptyTitle: { fontSize: 17, fontWeight: '700', color: C.text },
  emptyDesc: { fontSize: 14, color: C.text2, textAlign: 'center', lineHeight: 20 },

  card: {
    backgroundColor: C.white, borderRadius: RADIUS.md,
    flexDirection: 'row', alignItems: 'center',
    padding: 14, marginBottom: 10,
    borderWidth: 1, borderColor: C.border,
  },
  iconBox: {
    width: 50, height: 50, borderRadius: RADIUS.sm,
    backgroundColor: C.primaryLight,
    alignItems: 'center', justifyContent: 'center', marginRight: 14,
  },
  cardBody: { flex: 1 },
  cardDate: { fontSize: 15, fontWeight: '700', color: C.text, marginBottom: 3 },
  cardCount: { fontSize: 12, color: C.text2, marginBottom: 8 },
  pills: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  pill: { borderRadius: RADIUS.pill, backgroundColor: C.bg, paddingHorizontal: 8, paddingVertical: 3 },
  pillText: { fontSize: 11, fontWeight: '600', color: C.text2 },
});
