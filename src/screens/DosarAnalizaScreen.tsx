import React, { useState } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity } from 'react-native';
import { useRoute } from '@react-navigation/native';
import { Ionicons } from '@expo/vector-icons';
import { C, RADIUS } from '../theme';
import type { IDosarAnaliza } from './AnalizeMedicaleScreen';
import type { IRezultatAnaliza } from '../types';

const GROUPS: { stare: string; label: string }[] = [
  { stare: 'ANORMAL', label: 'Anormale'  },
  { stare: 'LIMITA',  label: 'La limită' },
  { stare: 'NORMAL',  label: 'Normale'   },
];

function AnalizeRow({ item }: { item: IRezultatAnaliza }) {
  return (
    <View style={styles.row}>
      <Text style={styles.rowName}>{item.denumire ?? '—'}</Text>
      <View style={styles.valRow}>
        <View style={styles.valBlock}>
          <Text style={styles.valLabel}>Valoare</Text>
          <Text style={styles.valNum}>
            {item.valoare ?? '—'}{item.unitate ? ` ${item.unitate}` : ''}
          </Text>
        </View>
        {(item.valoareMinima || item.valoareMaxima) ? (
          <View style={styles.valBlock}>
            <Text style={styles.valLabel}>Referință</Text>
            <Text style={styles.valRef}>
              {item.valoareMinima ?? '?'} – {item.valoareMaxima ?? '?'}{item.unitate ? ` ${item.unitate}` : ''}
            </Text>
          </View>
        ) : null}
      </View>
    </View>
  );
}

function Group({ label, items }: { label: string; items: IRezultatAnaliza[] }) {
  const [open, setOpen] = useState(false);

  return (
    <View style={styles.group}>
      <TouchableOpacity style={styles.groupHeader} onPress={() => setOpen(v => !v)} activeOpacity={0.75}>
        <Text style={styles.groupLabel}>{label}</Text>
        <View style={styles.groupCount}>
          <Text style={styles.groupCountText}>{items.length}</Text>
        </View>
        <Ionicons name={open ? 'chevron-up' : 'chevron-down'} size={16} color={C.text2} style={{ marginLeft: 8 }} />
      </TouchableOpacity>

      {open && (
        <View style={styles.groupBody}>
          {items.map((item, i) => (
            <React.Fragment key={item.id ?? i}>
              <AnalizeRow item={item} />
              {i < items.length - 1 && <View style={styles.sep} />}
            </React.Fragment>
          ))}
        </View>
      )}
    </View>
  );
}

export default function DosarAnalizaScreen() {
  const route = useRoute<any>();
  const dosar: IDosarAnaliza = route.params?.dosar;

  if (!dosar) return null;

  return (
    <ScrollView style={{ backgroundColor: C.bg }} contentContainerStyle={styles.list}>
      <Text style={styles.headerDate}>{dosar.label}</Text>
      <Text style={styles.total}>{dosar.analize.length} {dosar.analize.length === 1 ? 'analiză' : 'analize'}</Text>

      {GROUPS.map(g => {
        const items = dosar.analize.filter(a => a.stare === g.stare);
        if (!items.length) return null;
        return <Group key={g.stare} label={g.label} items={items} />;
      })}

      {dosar.analize.filter(a => !a.stare || a.stare === 'NECUNOSCUT').length > 0 && (
        <Group label="Necunoscut" items={dosar.analize.filter(a => !a.stare || a.stare === 'NECUNOSCUT')} />
      )}

      <View style={{ height: 40 }} />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  list: { paddingHorizontal: 20, paddingTop: 20 },

  headerDate: { fontSize: 22, fontWeight: '800', color: C.text, marginBottom: 4 },
  total: { fontSize: 13, color: C.text2, marginBottom: 20 },

  group: { marginBottom: 10 },
  groupHeader: {
    flexDirection: 'row', alignItems: 'center',
    backgroundColor: C.white, borderRadius: RADIUS.md, borderWidth: 1, borderColor: C.border,
    paddingHorizontal: 14, paddingVertical: 12,
  },
  groupLabel: { fontSize: 14, fontWeight: '700', color: C.text, flex: 1 },
  groupCount: { borderRadius: RADIUS.pill, backgroundColor: C.bg, paddingHorizontal: 8, paddingVertical: 2 },
  groupCountText: { fontSize: 12, fontWeight: '700', color: C.text2 },

  groupBody: {
    backgroundColor: C.white,
    borderWidth: 1, borderColor: C.border,
    borderTopWidth: 0,
    borderBottomLeftRadius: RADIUS.md, borderBottomRightRadius: RADIUS.md,
    overflow: 'hidden',
  },

  row: { padding: 14 },
  rowName: { fontSize: 14, fontWeight: '700', color: C.text, marginBottom: 10 },

  valRow: { flexDirection: 'row', gap: 28 },
  valBlock: {},
  valLabel: { fontSize: 10, fontWeight: '700', color: C.text2, textTransform: 'uppercase', letterSpacing: 0.5, marginBottom: 2 },
  valNum: { fontSize: 16, fontWeight: '800', color: C.text },
  valRef: { fontSize: 13, fontWeight: '600', color: C.text2 },

  sep: { height: 1, backgroundColor: C.border, marginHorizontal: 14 },
});
