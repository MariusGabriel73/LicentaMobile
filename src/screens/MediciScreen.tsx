import React, { useCallback, useEffect, useState } from 'react';
import { Text, TouchableOpacity, View, Alert, StyleSheet } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { EntityList } from '../components/EntityList';
import { Card, cardStyles } from '../components/Card';
import { getMedici, deleteMedic } from '../api/entities';
import type { IMedic } from '../types';

export default function MediciScreen() {
  const [data, setData] = useState<IMedic[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const navigation = useNavigation<any>();

  const load = useCallback(async () => {
    try { setData(await getMedici()); } catch { } finally { setLoading(false); setRefreshing(false); }
  }, []);

  useEffect(() => {
    load();
    navigation.setOptions({
      headerRight: () => (
        <TouchableOpacity onPress={() => navigation.navigate('MedicForm', {})} style={{ marginRight: 16 }}>
          <Text style={{ fontSize: 28, color: '#3498db' }}>+</Text>
        </TouchableOpacity>
      ),
    });
  }, []);

  const confirmDelete = (id: number) =>
    Alert.alert('Șterge', 'Ești sigur?', [
      { text: 'Anulează', style: 'cancel' },
      { text: 'Șterge', style: 'destructive', onPress: async () => { await deleteMedic(id); load(); } },
    ]);

  return (
    <EntityList
      data={data} loading={loading} refreshing={refreshing} onRefresh={() => { setRefreshing(true); load(); }}
      keyExtractor={item => String(item.id)}
      emptyText="Niciun medic găsit."
      renderItem={({ item }) => (
        <Card onPress={() => navigation.navigate('MedicForm', { item })}>
          <Text style={cardStyles.title}>
            Dr. {item.user ? `${item.user.lastName} ${item.user.firstName}` : '—'}
          </Text>
          {item.gradProfesional && <Text style={cardStyles.subtitle}>🎓 {item.gradProfesional}</Text>}
          {item.telefon && <Text style={cardStyles.subtitle}>📞 {item.telefon}</Text>}
          {item.sectie && <Text style={cardStyles.subtitle}>🏥 Secție: {item.sectie.nume}</Text>}
          <View style={styles.row}>
            <View style={[styles.badge, { backgroundColor: item.disponibil ? '#d1fae5' : '#fee2e2' }]}>
              <Text style={{ color: item.disponibil ? '#065f46' : '#991b1b', fontWeight: '700', fontSize: 12 }}>
                {item.disponibil ? 'Disponibil' : 'Indisponibil'}
              </Text>
            </View>
            <TouchableOpacity onPress={() => confirmDelete(item.id!)} style={{ padding: 6 }}>
              <Text style={{ color: '#e74c3c', fontWeight: '600' }}>Șterge</Text>
            </TouchableOpacity>
          </View>
        </Card>
      )}
    />
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginTop: 8 },
  badge: { borderRadius: 99, paddingHorizontal: 10, paddingVertical: 3 },
});
