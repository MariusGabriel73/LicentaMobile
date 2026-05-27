import React from 'react';
import { FlatList, RefreshControl, Text, StyleSheet, ActivityIndicator, View } from 'react-native';

interface Props<T> {
  data: T[];
  loading: boolean;
  refreshing: boolean;
  onRefresh: () => void;
  renderItem: ({ item }: { item: T }) => React.ReactElement;
  keyExtractor: (item: T) => string;
  emptyText?: string;
}

export function EntityList<T>({ data, loading, refreshing, onRefresh, renderItem, keyExtractor, emptyText = 'Nu există date.' }: Props<T>) {
  if (loading) return <ActivityIndicator style={{ flex: 1, marginTop: 40 }} size="large" color="#3498db" />;
  return (
    <FlatList
      data={data}
      keyExtractor={keyExtractor}
      renderItem={renderItem}
      refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
      contentContainerStyle={styles.list}
      ListEmptyComponent={<Text style={styles.empty}>{emptyText}</Text>}
    />
  );
}

const styles = StyleSheet.create({
  list: { padding: 16, paddingBottom: 32 },
  empty: { textAlign: 'center', marginTop: 60, color: '#aaa', fontSize: 15 },
});
