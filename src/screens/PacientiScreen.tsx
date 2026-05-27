import React, { useCallback, useEffect, useState } from 'react';
import { Text, TouchableOpacity, Alert } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { EntityList } from '../components/EntityList';
import { Card, cardStyles } from '../components/Card';
import { getPacienti, deletePacient } from '../api/entities';
import type { IPacient } from '../types';

export default function PacientiScreen() {
  const [data, setData] = useState<IPacient[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const navigation = useNavigation<any>();

  const load = useCallback(async () => {
    try { setData(await getPacienti()); } catch { } finally { setLoading(false); setRefreshing(false); }
  }, []);

  useEffect(() => {
    load();
    navigation.setOptions({
      headerRight: () => (
        <TouchableOpacity onPress={() => navigation.navigate('PacientForm', {})} style={{ marginRight: 16 }}>
          <Text style={{ fontSize: 28, color: '#3498db' }}>+</Text>
        </TouchableOpacity>
      ),
    });
  }, []);

  const confirmDelete = (id: number) =>
    Alert.alert('Șterge', 'Ești sigur?', [
      { text: 'Anulează', style: 'cancel' },
      { text: 'Șterge', style: 'destructive', onPress: async () => { await deletePacient(id); load(); } },
    ]);

  return (
    <EntityList
      data={data} loading={loading} refreshing={refreshing} onRefresh={() => { setRefreshing(true); load(); }}
      keyExtractor={item => String(item.id)}
      emptyText="Niciun pacient găsit."
      renderItem={({ item }) => (
        <Card onPress={() => navigation.navigate('PacientDetail', { id: item.id })}>
          <Text style={cardStyles.title}>
            {item.user ? `${item.user.lastName} ${item.user.firstName}` : `CNP: ${item.cnp}`}
          </Text>
          {item.cnp && <Text style={cardStyles.subtitle}>CNP: {item.cnp}</Text>}
          {item.telefon && <Text style={cardStyles.subtitle}>📞 {item.telefon}</Text>}
          {item.dataNasterii && <Text style={cardStyles.subtitle}>📅 {item.dataNasterii}</Text>}
          {item.adresa && <Text style={cardStyles.subtitle}>📍 {item.adresa}</Text>}
        </Card>
      )}
    />
  );
}
