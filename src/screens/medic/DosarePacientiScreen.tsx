import React, { useCallback, useEffect, useState } from 'react';
import { View, Text, TouchableOpacity, StyleSheet, TextInput, ActivityIndicator, RefreshControl, FlatList } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { getPacienti, getProgramariMedicPerioad } from '../../api/entities';
import { useAuth } from '../../context/AuthContext';
import type { IPacient, IProgramare } from '../../types';

export default function DosarePacientiScreen() {
  const { medic } = useAuth();
  const navigation = useNavigation<any>();
  const [pacienti, setPacienti] = useState<IPacient[]>([]);
  const [filtered, setFiltered] = useState<IPacient[]>([]);
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  // pacientIds cu care medicul a avut programări
  const [medicPacientIds, setMedicPacientIds] = useState<Set<number>>(new Set());

  const load = useCallback(async () => {
    try {
      const allPacienti = await getPacienti();

      // dacă e medic, filtrează după pacienții cu care a avut programări
      if (medic?.id) {
        const start = new Date();
        start.setFullYear(start.getFullYear() - 2);
        const end = new Date();
        end.setFullYear(end.getFullYear() + 1);
        const prog = await getProgramariMedicPerioad(medic.id, start.toISOString(), end.toISOString());
        const ids = new Set(prog.map((p: IProgramare) => p.pacient?.id).filter(Boolean) as number[]);
        setMedicPacientIds(ids);
        const myPacienti = allPacienti.filter(p => ids.has(p.id!));
        setPacienti(myPacienti);
        setFiltered(myPacienti);
      } else {
        setPacienti(allPacienti);
        setFiltered(allPacienti);
      }
    } catch { }
    finally { setLoading(false); setRefreshing(false); }
  }, [medic?.id]);

  useEffect(() => { load(); }, [medic]);

  useEffect(() => {
    const q = search.toLowerCase();
    setFiltered(pacienti.filter(p => {
      const name = `${p.user?.lastName ?? ''} ${p.user?.firstName ?? ''}`.toLowerCase();
      return name.includes(q) || (p.cnp ?? '').includes(q);
    }));
  }, [search, pacienti]);

  if (loading) return <ActivityIndicator style={{ flex: 1 }} size="large" color="#3498db" />;

  return (
    <View style={styles.container}>
      <TextInput
        style={styles.search}
        placeholder="Caută după nume sau CNP..."
        value={search}
        onChangeText={setSearch}
        clearButtonMode="while-editing"
      />
      <FlatList
        data={filtered}
        keyExtractor={item => String(item.id)}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => { setRefreshing(true); load(); }} />}
        contentContainerStyle={{ padding: 16, paddingTop: 8 }}
        ListEmptyComponent={<Text style={styles.empty}>Niciun pacient găsit.</Text>}
        renderItem={({ item }) => (
          <TouchableOpacity
            style={styles.card}
            onPress={() => navigation.navigate('DosarPacient', { pacientId: item.id, pacient: item })}
            activeOpacity={0.75}
          >
            <View style={styles.avatar}>
              <Text style={styles.avatarText}>
                {(item.user?.lastName?.[0] ?? item.cnp?.[0] ?? 'P').toUpperCase()}
              </Text>
            </View>
            <View style={styles.info}>
              <Text style={styles.name}>
                {item.user ? `${item.user.lastName} ${item.user.firstName}` : `CNP: ${item.cnp}`}
              </Text>
              {item.cnp && <Text style={styles.sub}>CNP: {item.cnp}</Text>}
              {item.telefon && <Text style={styles.sub}>📞 {item.telefon}</Text>}
            </View>
            <Text style={styles.arrow}>›</Text>
          </TouchableOpacity>
        )}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#f5f5f5' },
  search: {
    backgroundColor: '#fff', margin: 16, marginBottom: 8, borderRadius: 10,
    paddingHorizontal: 14, paddingVertical: 10, fontSize: 15,
    borderWidth: 1, borderColor: '#e5e7eb',
  },
  empty: { textAlign: 'center', color: '#aaa', marginTop: 40, fontSize: 14 },
  card: {
    backgroundColor: '#fff', borderRadius: 12, flexDirection: 'row', alignItems: 'center',
    padding: 14, marginBottom: 10,
    shadowColor: '#000', shadowOpacity: 0.06, shadowRadius: 4, shadowOffset: { width: 0, height: 2 },
  },
  avatar: {
    width: 44, height: 44, borderRadius: 22, backgroundColor: '#dbeafe',
    alignItems: 'center', justifyContent: 'center', marginRight: 12,
  },
  avatarText: { fontSize: 18, fontWeight: '700', color: '#1d4ed8' },
  info: { flex: 1 },
  name: { fontSize: 15, fontWeight: '700', color: '#1e293b' },
  sub: { fontSize: 13, color: '#7f8c8d', marginTop: 1 },
  arrow: { fontSize: 22, color: '#cbd5e1', fontWeight: '300' },
});
