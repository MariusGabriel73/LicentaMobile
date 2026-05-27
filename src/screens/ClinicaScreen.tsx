import React, { useCallback, useEffect, useState } from 'react';
import { Text, TouchableOpacity, Alert } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { EntityList } from '../components/EntityList';
import { Card, cardStyles } from '../components/Card';
import { getClinici, deleteClinica } from '../api/entities';
import type { IClinica } from '../types';

export default function ClinicaScreen() {
  const [data, setData] = useState<IClinica[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const navigation = useNavigation<any>();

  const load = useCallback(async () => {
    try { setData(await getClinici()); } catch { } finally { setLoading(false); setRefreshing(false); }
  }, []);

  useEffect(() => {
    load();
    navigation.setOptions({
      headerRight: () => (
        <TouchableOpacity onPress={() => navigation.navigate('ClinicaForm', {})} style={{ marginRight: 16 }}>
          <Text style={{ fontSize: 28, color: '#3498db' }}>+</Text>
        </TouchableOpacity>
      ),
    });
  }, []);

  return (
    <EntityList
      data={data} loading={loading} refreshing={refreshing} onRefresh={() => { setRefreshing(true); load(); }}
      keyExtractor={item => String(item.id)}
      emptyText="Nicio clinică găsită."
      renderItem={({ item }) => (
        <Card onPress={() => navigation.navigate('ClinicaForm', { item })}>
          <Text style={cardStyles.title}>{item.nume}</Text>
          {item.telefon && <Text style={cardStyles.subtitle}>📞 {item.telefon}</Text>}
          {item.email && <Text style={cardStyles.subtitle}>✉️ {item.email}</Text>}
          {item.locatie && (
            <Text style={cardStyles.subtitle}>
              📍 {[item.locatie.oras, item.locatie.adresa].filter(Boolean).join(', ')}
            </Text>
          )}
          <TouchableOpacity onPress={() => Alert.alert('Șterge', 'Ești sigur?', [
            { text: 'Anulează', style: 'cancel' },
            { text: 'Șterge', style: 'destructive', onPress: async () => { await deleteClinica(item.id!); load(); } },
          ])} style={{ marginTop: 8, alignSelf: 'flex-end', padding: 6 }}>
            <Text style={{ color: '#e74c3c', fontWeight: '600' }}>Șterge</Text>
          </TouchableOpacity>
        </Card>
      )}
    />
  );
}
