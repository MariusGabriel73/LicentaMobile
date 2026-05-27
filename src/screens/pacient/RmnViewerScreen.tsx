import React, { useCallback, useEffect, useState } from 'react';
import {
  View, Text, TouchableOpacity, FlatList, StyleSheet,
  Alert, ActivityIndicator, RefreshControl,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import * as FileSystem from 'expo-file-system/legacy';
import * as Sharing from 'expo-sharing';
import dayjs from 'dayjs';
import client from '../../api/client';
import { getToken } from '../../api/auth';
import { C, RADIUS } from '../../theme';

interface DicomFile { id: number; fileName: string; fileSize: number; uploadDate: string; }

function formatSize(bytes: number) {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

export default function RmnViewerScreen() {
  const [files, setFiles] = useState<DicomFile[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [downloading, setDownloading] = useState<number | null>(null);

  const load = useCallback(async () => {
    try { setFiles((await client.get<DicomFile[]>('/api/dicom/list')).data); }
    catch {} finally { setLoading(false); setRefreshing(false); }
  }, []);

  useEffect(() => { load(); }, []);

  const handleOpen = async (item: DicomFile) => {
    if (downloading !== null) return;
    setDownloading(item.id);
    try {
      const token = await getToken();
      const baseURL = (client.defaults.baseURL ?? 'http://localhost:8080').replace(/\/$/, '');
      const url = `${baseURL}/api/dicom/${item.id}`;

      // XHR cu arraybuffer — cea mai compatibilă metodă în React Native / Hermes
      const buffer = await new Promise<ArrayBuffer>((resolve, reject) => {
        const xhr = new XMLHttpRequest();
        xhr.open('GET', url);
        xhr.setRequestHeader('Authorization', `Bearer ${token}`);
        xhr.responseType = 'arraybuffer';
        xhr.onload = () => {
          if (xhr.status === 200) resolve(xhr.response);
          else reject(new Error(`Server HTTP ${xhr.status}`));
        };
        xhr.onerror = () => reject(new Error('Eroare de rețea (XHR)'));
        xhr.ontimeout = () => reject(new Error('Timeout'));
        xhr.timeout = 30000;
        xhr.send();
      });

      // ArrayBuffer → base64 în chunks de 8KB
      const bytes = new Uint8Array(buffer);
      let binary = '';
      const chunk = 8192;
      for (let i = 0; i < bytes.length; i += chunk) {
        binary += String.fromCharCode(...(bytes.subarray(i, i + chunk) as any));
      }
      const base64 = btoa(binary);

      const localUri = FileSystem.documentDirectory! + item.fileName;
      await FileSystem.writeAsStringAsync(localUri, base64, {
        encoding: FileSystem.EncodingType.Base64,
      });

      const canShare = await Sharing.isAvailableAsync();
      if (canShare) {
        await Sharing.shareAsync(localUri, { UTI: 'org.dcm.dicom', mimeType: 'application/dicom' });
      } else {
        Alert.alert('Descărcat', 'Fișierul a fost salvat pe dispozitiv.');
      }
    } catch (e: any) {
      Alert.alert('Eroare', e?.message ?? String(e));
    } finally {
      setDownloading(null);
    }
  };

  const handleDelete = (id: number) =>
    Alert.alert('Șterge fișier', 'Ești sigur că vrei să ștergi acest fișier?', [
      { text: 'Anulează', style: 'cancel' },
      { text: 'Șterge', style: 'destructive', onPress: async () => {
        try { await client.delete(`/api/dicom/${id}`); load(); }
        catch { Alert.alert('Eroare', 'Nu s-a putut șterge fișierul.'); }
      }},
    ]);

  if (loading) return (
    <View style={{ flex: 1, backgroundColor: C.bg, justifyContent: 'center', alignItems: 'center' }}>
      <ActivityIndicator size="large" color={C.primary} />
    </View>
  );

  return (
    <FlatList
      data={files}
      keyExtractor={item => String(item.id)}
      style={{ backgroundColor: C.bg }}
      contentContainerStyle={styles.list}
      refreshControl={
        <RefreshControl refreshing={refreshing} onRefresh={() => { setRefreshing(true); load(); }} tintColor={C.primary} />
      }
      ListEmptyComponent={
        <View style={styles.empty}>
          <Ionicons name="images-outline" size={52} color={C.border} />
          <Text style={styles.emptyTitle}>Niciun fișier DICOM</Text>
          <Text style={styles.emptyDesc}>Fișierele RMN/CT pot fi încărcate din aplicația web.</Text>
        </View>
      }
      renderItem={({ item }) => {
        const isLoading = downloading === item.id;
        return (
          <View style={styles.card}>
            <View style={styles.iconBox}>
              <Ionicons name="document-outline" size={22} color={C.primary} />
            </View>
            <View style={styles.info}>
              <Text style={styles.fileName} numberOfLines={1}>{item.fileName}</Text>
              <Text style={styles.meta}>
                {formatSize(item.fileSize)} · {dayjs(item.uploadDate).format('D MMM YYYY')}
              </Text>
            </View>
            <View style={styles.actions}>
              <TouchableOpacity
                style={styles.openBtn}
                onPress={() => handleOpen(item)}
                disabled={isLoading}
                activeOpacity={0.75}
              >
                {isLoading
                  ? <ActivityIndicator size="small" color={C.primary} />
                  : <Ionicons name="open-outline" size={18} color={C.primary} />
                }
              </TouchableOpacity>
              <TouchableOpacity
                style={styles.deleteBtn}
                onPress={() => handleDelete(item.id)}
                activeOpacity={0.75}
              >
                <Ionicons name="trash-outline" size={18} color={C.text2} />
              </TouchableOpacity>
            </View>
          </View>
        );
      }}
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
    width: 44, height: 44, borderRadius: RADIUS.sm,
    backgroundColor: C.primaryLight,
    alignItems: 'center', justifyContent: 'center', marginRight: 12,
  },
  info: { flex: 1 },
  fileName: { fontSize: 14, fontWeight: '700', color: C.text, marginBottom: 3 },
  meta: { fontSize: 12, color: C.text2 },
  actions: { flexDirection: 'row', gap: 4, marginLeft: 8 },
  openBtn: {
    width: 38, height: 38, borderRadius: RADIUS.sm,
    backgroundColor: C.primaryLight,
    alignItems: 'center', justifyContent: 'center',
  },
  deleteBtn: {
    width: 38, height: 38, borderRadius: RADIUS.sm,
    backgroundColor: C.bg,
    alignItems: 'center', justifyContent: 'center',
  },
});
