import React, { useCallback, useEffect, useState } from 'react';
import {
  View, Text, TouchableOpacity, StyleSheet,
  ActivityIndicator, RefreshControl, FlatList, Modal, ScrollView, Pressable,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import dayjs from 'dayjs';
import 'dayjs/locale/ro';
import { getProgramariPacient } from '../../api/entities';
import { useAuth } from '../../context/AuthContext';
import { C, RADIUS, SHADOW } from '../../theme';
import type { IProgramare } from '../../types';

dayjs.locale('ro');

const LUNI = ['Ian','Feb','Mar','Apr','Mai','Iun','Iul','Aug','Sep','Oct','Nov','Dec'];

export default function ReteteleScreen() {
  const { pacient } = useAuth();
  const [programari, setProgramari] = useState<IProgramare[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [selected, setSelected] = useState<IProgramare | null>(null);

  const load = useCallback(async () => {
    if (!pacient?.id) return;
    try { setProgramari(await getProgramariPacient(pacient.id)); }
    catch {} finally { setLoading(false); setRefreshing(false); }
  }, [pacient?.id]);

  useEffect(() => { load(); }, [pacient?.id]);

  const retete = programari
    .filter(p => p.fisaMedicala)
    .sort((a, b) => (b.fisaMedicala?.dataConsultatie ?? '').localeCompare(a.fisaMedicala?.dataConsultatie ?? ''));

  if (loading) return (
    <View style={{ flex: 1, backgroundColor: C.bg, justifyContent: 'center', alignItems: 'center' }}>
      <ActivityIndicator size="large" color={C.primary} />
    </View>
  );

  return (
    <>
      <FlatList
        data={retete}
        keyExtractor={item => String(item.id)}
        style={{ backgroundColor: C.bg }}
        contentContainerStyle={styles.list}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={() => { setRefreshing(true); load(); }} tintColor={C.primary} />
        }
        ListEmptyComponent={
          <View style={styles.empty}>
            <Ionicons name="document-text-outline" size={52} color={C.border} />
            <Text style={styles.emptyTitle}>Nicio rețetă înregistrată</Text>
            <Text style={styles.emptyDesc}>Rețetele scrise de medic vor apărea aici după consultație.</Text>
          </View>
        }
        renderItem={({ item: p }) => <RetetaCard p={p} onPress={() => setSelected(p)} />}
      />

      <Modal visible={!!selected} animationType="slide" presentationStyle="pageSheet" onRequestClose={() => setSelected(null)}>
        {selected && <RetetaDetail p={selected} onClose={() => setSelected(null)} />}
      </Modal>
    </>
  );
}

function RetetaCard({ p, onPress }: { p: IProgramare; onPress: () => void }) {
  const fm = p.fisaMedicala!;
  const dt = fm.dataConsultatie ? dayjs(fm.dataConsultatie) : (p.dataProgramare ? dayjs(p.dataProgramare) : null);
  const medic = p.medic?.user
    ? `Dr. ${p.medic.user.lastName} ${p.medic.user.firstName}`.trim()
    : p.medic?.gradProfesional ? `Dr. ${p.medic.gradProfesional}` : '—';

  return (
    <TouchableOpacity style={styles.card} onPress={onPress} activeOpacity={0.75}>
      <View style={[styles.accent, { backgroundColor: C.primary }]} />
      <View style={styles.dateCol}>
        {dt ? (
          <>
            <Text style={styles.dateDay}>{dt.format('D')}</Text>
            <Text style={styles.dateMon}>{LUNI[dt.month()]}</Text>
            <Text style={styles.dateYear}>{dt.format('YYYY')}</Text>
          </>
        ) : <Text style={styles.dateDay}>—</Text>}
      </View>
      <View style={styles.body}>
        <Text style={styles.medicName}>{medic}</Text>
        {p.medic?.sectie?.nume ? <Text style={styles.sub}>{p.medic.sectie.nume}</Text> : null}
        {p.clinica?.nume ? <Text style={styles.clinica}>{p.clinica.nume}</Text> : null}
        {fm.diagnostic ? (
          <Text style={styles.diagnostic} numberOfLines={1}>
            {fm.diagnostic}
          </Text>
        ) : null}
      </View>
      <Ionicons name="chevron-forward" size={18} color={C.text2} style={{ alignSelf: 'center', marginRight: 12 }} />
    </TouchableOpacity>
  );
}

function RetetaDetail({ p, onClose }: { p: IProgramare; onClose: () => void }) {
  const fm = p.fisaMedicala!;
  const dt = fm.dataConsultatie ? dayjs(fm.dataConsultatie) : (p.dataProgramare ? dayjs(p.dataProgramare) : null);
  const medic = p.medic?.user
    ? `Dr. ${p.medic.user.lastName} ${p.medic.user.firstName}`.trim()
    : p.medic?.gradProfesional ? `Dr. ${p.medic.gradProfesional}` : '—';

  return (
    <View style={styles.detailRoot}>
      <View style={styles.detailHeader}>
        <Text style={styles.detailTitle}>Rețetă medicală</Text>
        <Pressable onPress={onClose} hitSlop={12} style={styles.closeBtn}>
          <Ionicons name="close" size={22} color={C.text} />
        </Pressable>
      </View>

      <ScrollView contentContainerStyle={styles.detailContent} showsVerticalScrollIndicator={false}>
        {/* Medic + date */}
        <View style={styles.metaCard}>
          <View style={styles.metaRow}>
            <Ionicons name="person-outline" size={16} color={C.primary} style={styles.metaIcon} />
            <Text style={styles.metaText}>{medic}</Text>
          </View>
          {p.medic?.sectie?.nume ? (
            <View style={styles.metaRow}>
              <Ionicons name="git-branch-outline" size={16} color={C.primary} style={styles.metaIcon} />
              <Text style={styles.metaText}>{p.medic.sectie.nume}</Text>
            </View>
          ) : null}
          {p.clinica?.nume ? (
            <View style={styles.metaRow}>
              <Ionicons name="business-outline" size={16} color={C.primary} style={styles.metaIcon} />
              <Text style={styles.metaText}>{p.clinica.nume}</Text>
            </View>
          ) : null}
          {dt ? (
            <View style={styles.metaRow}>
              <Ionicons name="calendar-outline" size={16} color={C.primary} style={styles.metaIcon} />
              <Text style={styles.metaText}>{dt.format('D MMMM YYYY, HH:mm')}</Text>
            </View>
          ) : null}
        </View>

        {fm.diagnostic ? (
          <Section icon="medkit-outline" title="Diagnostic">
            <Text style={styles.bodyText}>{fm.diagnostic}</Text>
          </Section>
        ) : null}

        {fm.tratament ? (
          <Section icon="fitness-outline" title="Tratament">
            <Text style={styles.bodyText}>{fm.tratament}</Text>
          </Section>
        ) : null}

        {fm.recomandari ? (
          <Section icon="bulb-outline" title="Recomandări">
            <Text style={styles.bodyText}>{fm.recomandari}</Text>
          </Section>
        ) : null}

        <View style={{ height: 40 }} />
      </ScrollView>
    </View>
  );
}

function Section({ icon, title, children }: {
  icon: React.ComponentProps<typeof Ionicons>['name'];
  title: string; children: React.ReactNode;
}) {
  return (
    <View style={styles.section}>
      <View style={styles.sectionHeader}>
        <View style={styles.sectionIcon}>
          <Ionicons name={icon} size={16} color={C.primary} />
        </View>
        <Text style={styles.sectionTitle}>{title}</Text>
      </View>
      <View style={styles.sectionBody}>{children}</View>
    </View>
  );
}

const styles = StyleSheet.create({
  list: { paddingHorizontal: 20, paddingTop: 16, paddingBottom: 40 },

  empty: { alignItems: 'center', paddingTop: 60, gap: 12, paddingHorizontal: 32 },
  emptyTitle: { fontSize: 17, fontWeight: '700', color: C.text },
  emptyDesc: { fontSize: 14, color: C.text2, textAlign: 'center', lineHeight: 20 },

  card: {
    backgroundColor: C.white, borderRadius: RADIUS.md,
    flexDirection: 'row', marginBottom: 10,
    borderWidth: 1, borderColor: C.border, overflow: 'hidden',
  },
  accent: { width: 4 },
  dateCol: { width: 52, alignItems: 'center', justifyContent: 'center', paddingVertical: 16 },
  dateDay: { fontSize: 20, fontWeight: '800', color: C.text },
  dateMon: { fontSize: 10, fontWeight: '700', color: C.text2, textTransform: 'uppercase' },
  dateYear: { fontSize: 10, fontWeight: '600', color: C.text2 },
  body: { flex: 1, paddingVertical: 14 },
  medicName: { fontSize: 14, fontWeight: '700', color: C.text, marginBottom: 2 },
  sub: { fontSize: 12, color: C.text2 },
  clinica: { fontSize: 12, color: C.primary, fontWeight: '600', marginTop: 2 },
  diagnostic: { fontSize: 12, color: C.text2, fontStyle: 'italic', marginTop: 6 },

  detailRoot: { flex: 1, backgroundColor: C.bg },
  detailHeader: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
    paddingHorizontal: 20, paddingTop: 20, paddingBottom: 16,
    backgroundColor: C.white, borderBottomWidth: 1, borderBottomColor: C.border,
  },
  detailTitle: { fontSize: 17, fontWeight: '800', color: C.text },
  closeBtn: { width: 34, height: 34, borderRadius: 17, backgroundColor: C.bg, alignItems: 'center', justifyContent: 'center' },
  detailContent: { paddingHorizontal: 20, paddingTop: 20 },

  metaCard: {
    backgroundColor: C.white, borderRadius: RADIUS.md,
    borderWidth: 1, borderColor: C.border, padding: 16, marginBottom: 16, gap: 10,
  },
  metaRow: { flexDirection: 'row', alignItems: 'center' },
  metaIcon: { marginRight: 10 },
  metaText: { fontSize: 14, color: C.text, fontWeight: '500', flex: 1 },

  section: { marginBottom: 12 },
  sectionHeader: { flexDirection: 'row', alignItems: 'center', marginBottom: 8 },
  sectionIcon: { width: 28, height: 28, borderRadius: 8, backgroundColor: C.primaryLight, alignItems: 'center', justifyContent: 'center', marginRight: 8 },
  sectionTitle: { fontSize: 12, fontWeight: '800', color: C.text2, textTransform: 'uppercase', letterSpacing: 0.8 },
  sectionBody: {
    backgroundColor: C.white, borderRadius: RADIUS.md,
    borderWidth: 1, borderColor: C.border, padding: 16,
  },
  bodyText: { fontSize: 15, color: C.text, lineHeight: 22 },
});
