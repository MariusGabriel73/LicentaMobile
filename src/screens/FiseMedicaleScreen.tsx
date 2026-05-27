import React, { useCallback, useEffect, useState } from 'react';
import { Text, TouchableOpacity, Alert } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { EntityList } from '../components/EntityList';
import { Card, cardStyles } from '../components/Card';
import { getFiseMedicale, deleteFisaMedicala } from '../api/entities';
import type { IFisaMedicala } from '../types';

export default function FiseMedicaleScreen() {
  const [data, setData] = useState<IFisaMedicala[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const navigation = useNavigation<any>();

  const load = useCallback(async () => {
    try { setData(await getFiseMedicale()); } catch { } finally { setLoading(false); setRefreshing(false); }
  }, []);

  useEffect(() => {
    load();
    navigation.setOptions({
      headerRight: () => (
        <TouchableOpacity onPress={() => navigation.navigate('FisaMedicalaForm', {})} style={{ marginRight: 16 }}>
          <Text style={{ fontSize: 28, color: '#3498db' }}>+</Text>
        </TouchableOpacity>
      ),
    });
  }, []);

  return (
    <EntityList
      data={data} loading={loading} refreshing={refreshing} onRefresh={() => { setRefreshing(true); load(); }}
      keyExtractor={item => String(item.id)}
      emptyText="Nicio fișă medicală găsită."
      renderItem={({ item }) => (
        <Card onPress={() => navigation.navigate('FisaMedicalaForm', { item })}>
          <Text style={cardStyles.title}>Fișă #{item.id}</Text>
          {item.dataConsultatie && <Text style={cardStyles.subtitle}>📅 {new Date(item.dataConsultatie).toLocaleDateString('ro-RO')}</Text>}
          {item.diagnostic && <Text style={cardStyles.subtitle}>🔬 Diagnostic: {item.diagnostic}</Text>}
          {item.tratament && <Text style={cardStyles.subtitle}>💊 Tratament: {item.tratament}</Text>}
          {item.recomandari && <Text style={cardStyles.subtitle}>📋 Recomandări: {item.recomandari}</Text>}
          <TouchableOpacity onPress={() => Alert.alert('Șterge', 'Ești sigur?', [
            { text: 'Anulează', style: 'cancel' },
            { text: 'Șterge', style: 'destructive', onPress: async () => { await deleteFisaMedicala(item.id!); load(); } },
          ])} style={{ marginTop: 8, alignSelf: 'flex-end', padding: 6 }}>
            <Text style={{ color: '#e74c3c', fontWeight: '600' }}>Șterge</Text>
          </TouchableOpacity>
        </Card>
      )}
    />
  );
}
