import React, { useCallback, useEffect, useState } from 'react';
import { Text, TouchableOpacity, Alert } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { EntityList } from '../components/EntityList';
import { Card, cardStyles } from '../components/Card';
import { getRapoarte, deleteRaport } from '../api/entities';
import type { IRaportProgramare } from '../types';

export default function RapoarteScreen() {
  const [data, setData] = useState<IRaportProgramare[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const navigation = useNavigation<any>();

  const load = useCallback(async () => {
    try { setData(await getRapoarte()); } catch { } finally { setLoading(false); setRefreshing(false); }
  }, []);

  useEffect(() => { load(); }, []);

  return (
    <EntityList
      data={data} loading={loading} refreshing={refreshing} onRefresh={() => { setRefreshing(true); load(); }}
      keyExtractor={item => String(item.id)}
      emptyText="Niciun raport găsit."
      renderItem={({ item }) => (
        <Card>
          <Text style={cardStyles.title}>Raport #{item.id}</Text>
          {item.oraProgramata && <Text style={cardStyles.subtitle}>🕐 Ora programată: {new Date(item.oraProgramata).toLocaleString('ro-RO')}</Text>}
          {item.oraInceputConsultatie && <Text style={cardStyles.subtitle}>🕐 Ora start: {new Date(item.oraInceputConsultatie).toLocaleString('ro-RO')}</Text>}
          {item.durataConsultatie != null && <Text style={cardStyles.subtitle}>⏱ Durată: {item.durataConsultatie} min</Text>}
          <TouchableOpacity onPress={() => Alert.alert('Șterge', 'Ești sigur?', [
            { text: 'Anulează', style: 'cancel' },
            { text: 'Șterge', style: 'destructive', onPress: async () => { await deleteRaport(item.id!); load(); } },
          ])} style={{ marginTop: 8, alignSelf: 'flex-end', padding: 6 }}>
            <Text style={{ color: '#e74c3c', fontWeight: '600' }}>Șterge</Text>
          </TouchableOpacity>
        </Card>
      )}
    />
  );
}
