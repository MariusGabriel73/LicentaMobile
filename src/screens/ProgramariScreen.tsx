import React, { useCallback, useEffect, useState } from 'react';
import { View, Text, TouchableOpacity, Alert, StyleSheet } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { EntityList } from '../components/EntityList';
import { Card, cardStyles } from '../components/Card';
import { StatusBadge } from '../components/StatusBadge';
import { getProgramari, deleteProgramare } from '../api/entities';
import type { IProgramare } from '../types';

export default function ProgramariScreen() {
  const [data, setData] = useState<IProgramare[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const navigation = useNavigation<any>();

  const load = useCallback(async () => {
    try { setData(await getProgramari()); } catch { } finally { setLoading(false); setRefreshing(false); }
  }, []);

  useEffect(() => {
    load();
    navigation.setOptions({
      headerRight: () => (
        <TouchableOpacity onPress={() => navigation.navigate('ProgramareForm', {})} style={{ marginRight: 16 }}>
          <Text style={{ fontSize: 28, color: '#3498db' }}>+</Text>
        </TouchableOpacity>
      ),
    });
  }, []);

  const confirmDelete = (id: number) =>
    Alert.alert('Șterge', 'Ești sigur?', [
      { text: 'Anulează', style: 'cancel' },
      { text: 'Șterge', style: 'destructive', onPress: async () => { await deleteProgramare(id); load(); } },
    ]);

  return (
    <EntityList
      data={data} loading={loading} refreshing={refreshing} onRefresh={() => { setRefreshing(true); load(); }}
      keyExtractor={item => String(item.id)}
      emptyText="Nicio programare găsită."
      renderItem={({ item }) => (
        <Card onPress={() => navigation.navigate('ProgramareForm', { item })}>
          <Text style={cardStyles.title}>
            {item.pacient?.user ? `${item.pacient.user.lastName} ${item.pacient.user.firstName}` : item.pacient?.cnp ?? 'Pacient necunoscut'}
          </Text>
          <Text style={cardStyles.subtitle}>
            Dr. {item.medic?.user ? `${item.medic.user.lastName} ${item.medic.user.firstName}` : item.medic?.gradProfesional ?? '—'}
          </Text>
          {item.clinica && <Text style={cardStyles.subtitle}>{item.clinica.nume}</Text>}
          {item.dataProgramare && <Text style={cardStyles.subtitle}>{new Date(item.dataProgramare).toLocaleString('ro-RO')}</Text>}
          {item.observatii ? <Text style={cardStyles.subtitle}>📝 {item.observatii}</Text> : null}
          <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
            <StatusBadge status={item.status} />
            <TouchableOpacity onPress={() => confirmDelete(item.id!)} style={styles.deleteBtn}>
              <Text style={styles.deleteText}>Șterge</Text>
            </TouchableOpacity>
          </View>
        </Card>
      )}
    />
  );
}

const styles = StyleSheet.create({
  deleteBtn: { paddingHorizontal: 12, paddingVertical: 4, backgroundColor: '#fee2e2', borderRadius: 8 },
  deleteText: { color: '#991b1b', fontWeight: '600', fontSize: 13 },
});
