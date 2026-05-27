import React, { useState } from 'react';
import {
  View, Text, TextInput, TouchableOpacity, StyleSheet,
  ScrollView, Alert, ActivityIndicator,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import dayjs from 'dayjs';
import 'dayjs/locale/ro';
import { logout } from '../api/auth';
import { useAuth } from '../context/AuthContext';
import { saveAccount, updatePacient } from '../api/entities';
import { C, RADIUS } from '../theme';

dayjs.locale('ro');

interface Props { onLogout: () => void; }

function InfoRow({ icon, label, value }: { icon: React.ComponentProps<typeof Ionicons>['name']; label: string; value: string }) {
  return (
    <View style={styles.row}>
      <View style={styles.rowIcon}>
        <Ionicons name={icon} size={16} color={C.primary} />
      </View>
      <View style={styles.rowText}>
        <Text style={styles.rowLabel}>{label}</Text>
        <Text style={styles.rowValue}>{value}</Text>
      </View>
    </View>
  );
}

function EditRow({ icon, label, value, onChangeText, keyboardType, autoCapitalize }: {
  icon: React.ComponentProps<typeof Ionicons>['name'];
  label: string;
  value: string;
  onChangeText: (t: string) => void;
  keyboardType?: 'default' | 'email-address' | 'phone-pad';
  autoCapitalize?: 'none' | 'words' | 'sentences';
}) {
  return (
    <View style={styles.row}>
      <View style={styles.rowIcon}>
        <Ionicons name={icon} size={16} color={C.primary} />
      </View>
      <View style={styles.rowText}>
        <Text style={styles.rowLabel}>{label}</Text>
        <TextInput
          style={styles.input}
          value={value}
          onChangeText={onChangeText}
          keyboardType={keyboardType ?? 'default'}
          autoCapitalize={autoCapitalize ?? 'sentences'}
          autoCorrect={false}
          placeholderTextColor={C.text2}
        />
      </View>
    </View>
  );
}

export default function ProfilScreen({ onLogout }: Props) {
  const { account, pacient, loading, reload } = useAuth();
  const [editMode, setEditMode] = useState(false);
  const [saving, setSaving] = useState(false);

  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [email, setEmail] = useState('');
  const [telefon, setTelefon] = useState('');
  const [adresa, setAdresa] = useState('');
  const [cnp, setCnp] = useState('');
  const [dataNasterii, setDataNasterii] = useState('');

  const startEdit = () => {
    setFirstName(account?.firstName ?? '');
    setLastName(account?.lastName ?? '');
    setEmail(account?.email ?? '');
    setTelefon(pacient?.telefon ?? '');
    setAdresa(pacient?.adresa ?? '');
    setCnp(pacient?.cnp ?? '');
    setDataNasterii(pacient?.dataNasterii ?? '');
    setEditMode(true);
  };

  const handleSave = async () => {
    if (!email.trim()) {
      Alert.alert('Eroare', 'Email-ul nu poate fi gol.');
      return;
    }
    setSaving(true);
    try {
      await saveAccount({ login: account.login, firstName, lastName, email: email.trim() });
      if (pacient?.id) {
        await updatePacient(pacient.id, { ...pacient, telefon, adresa, cnp, dataNasterii: dataNasterii || undefined });
      }
      await reload();
      setEditMode(false);
    } catch {
      Alert.alert('Eroare', 'Nu s-au putut salva modificările.');
    } finally {
      setSaving(false);
    }
  };

  const handleLogout = () =>
    Alert.alert('Delogare', 'Ești sigur că vrei să ieși din cont?', [
      { text: 'Anulează', style: 'cancel' },
      { text: 'Ieși din cont', style: 'destructive', onPress: async () => { await logout(); onLogout(); } },
    ]);

  if (loading) return (
    <View style={{ flex: 1, backgroundColor: C.bg, justifyContent: 'center', alignItems: 'center' }}>
      <ActivityIndicator size="large" color={C.primary} />
    </View>
  );

  const numeFull = account?.firstName && account?.lastName
    ? `${account.firstName} ${account.lastName}` : account?.login ?? 'Utilizator';
  const initiale = account?.firstName?.[0]?.toUpperCase() ?? account?.login?.[0]?.toUpperCase() ?? '?';
  const dataNasteriiFormatted = pacient?.dataNasterii ? dayjs(pacient.dataNasterii).format('D MMMM YYYY') : null;

  const roleLabel = (r: string) => {
    if (r === 'ROLE_PACIENT') return 'Pacient';
    if (r === 'ROLE_MEDIC') return 'Medic';
    if (r === 'ROLE_ADMIN') return 'Administrator';
    return r.replace('ROLE_', '');
  };

  return (
    <ScrollView
      style={styles.root}
      contentContainerStyle={styles.content}
      showsVerticalScrollIndicator={false}
      keyboardShouldPersistTaps="handled"
    >
      {/* ── Avatar ── */}
      <View style={styles.avatarSection}>
        <View style={styles.avatarOuter}>
          <View style={styles.avatar}>
            <Text style={styles.avatarLetter}>{initiale}</Text>
          </View>
        </View>
        {!editMode && (
          <>
            <Text style={styles.name}>{numeFull}</Text>
            {account?.email ? <Text style={styles.emailText}>{account.email}</Text> : null}
            {account?.authorities?.length > 0 && (
              <View style={styles.roleRow}>
                {account.authorities.map((r: string) => (
                  <View key={r} style={styles.rolePill}>
                    <Text style={styles.roleText}>{roleLabel(r)}</Text>
                  </View>
                ))}
              </View>
            )}
            <TouchableOpacity style={styles.editBtn} onPress={startEdit} activeOpacity={0.75}>
              <Ionicons name="pencil-outline" size={14} color={C.primary} style={{ marginRight: 6 }} />
              <Text style={styles.editBtnText}>Editează profilul</Text>
            </TouchableOpacity>
          </>
        )}
      </View>

      {/* ── Cont ── */}
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Cont</Text>
        <View style={styles.card}>
          {account?.login && <InfoRow icon="person-outline" label="Utilizator" value={`@${account.login}`} />}
          {editMode ? (
            <>
              <EditRow icon="text-outline" label="Prenume" value={firstName} onChangeText={setFirstName} autoCapitalize="words" />
              <EditRow icon="text-outline" label="Nume" value={lastName} onChangeText={setLastName} autoCapitalize="words" />
              <EditRow icon="mail-outline" label="Email" value={email} onChangeText={setEmail} keyboardType="email-address" autoCapitalize="none" />
            </>
          ) : (
            account?.email && <InfoRow icon="mail-outline" label="Email" value={account.email} />
          )}
        </View>
      </View>

      {/* ── Date personale ── */}
      {pacient && (
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Date personale</Text>
          <View style={styles.card}>
            {editMode ? (
              <>
                <EditRow icon="card-outline" label="CNP" value={cnp} onChangeText={setCnp} keyboardType="phone-pad" autoCapitalize="none" />
                <EditRow icon="gift-outline" label="Data nașterii (YYYY-MM-DD)" value={dataNasterii} onChangeText={setDataNasterii} autoCapitalize="none" />
                <EditRow icon="call-outline" label="Telefon" value={telefon} onChangeText={setTelefon} keyboardType="phone-pad" autoCapitalize="none" />
                <EditRow icon="location-outline" label="Adresă" value={adresa} onChangeText={setAdresa} />
              </>
            ) : (
              <>
                {pacient.cnp && <InfoRow icon="card-outline" label="CNP" value={pacient.cnp} />}
                {dataNasteriiFormatted && <InfoRow icon="gift-outline" label="Data nașterii" value={dataNasteriiFormatted} />}
                {pacient.telefon && <InfoRow icon="call-outline" label="Telefon" value={pacient.telefon} />}
                {pacient.adresa && <InfoRow icon="location-outline" label="Adresă" value={pacient.adresa} />}
              </>
            )}
          </View>
        </View>
      )}

      {/* ── Acțiuni editare ── */}
      {editMode && (
        <View style={styles.editActions}>
          <TouchableOpacity style={styles.saveBtn} onPress={handleSave} activeOpacity={0.8} disabled={saving}>
            {saving
              ? <ActivityIndicator size="small" color={C.white} />
              : <Text style={styles.saveBtnText}>Salvează</Text>
            }
          </TouchableOpacity>
          <TouchableOpacity style={styles.cancelBtn} onPress={() => setEditMode(false)} activeOpacity={0.8} disabled={saving}>
            <Text style={styles.cancelBtnText}>Anulează</Text>
          </TouchableOpacity>
        </View>
      )}

      {/* ── Delogare ── */}
      {!editMode && (
        <TouchableOpacity style={styles.logoutBtn} onPress={handleLogout} activeOpacity={0.8}>
          <Ionicons name="log-out-outline" size={18} color={C.text2} style={{ marginRight: 8 }} />
          <Text style={styles.logoutText}>Ieși din cont</Text>
        </TouchableOpacity>
      )}

      <View style={{ height: 40 }} />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: C.bg },
  content: { paddingHorizontal: 20, paddingTop: 24 },

  avatarSection: { alignItems: 'center', marginBottom: 32 },
  avatarOuter: {
    width: 90, height: 90, borderRadius: 45,
    backgroundColor: C.primaryLight,
    alignItems: 'center', justifyContent: 'center', marginBottom: 14,
  },
  avatar: {
    width: 78, height: 78, borderRadius: 39,
    backgroundColor: C.primary, alignItems: 'center', justifyContent: 'center',
  },
  avatarLetter: { fontSize: 34, fontWeight: '800', color: C.white },
  name: { fontSize: 22, fontWeight: '800', color: C.text, marginBottom: 4 },
  emailText: { fontSize: 14, color: C.text2, marginBottom: 12 },
  roleRow: { flexDirection: 'row', gap: 8, flexWrap: 'wrap', justifyContent: 'center', marginBottom: 16 },
  rolePill: { backgroundColor: C.primaryLight, borderRadius: RADIUS.pill, paddingHorizontal: 14, paddingVertical: 5 },
  roleText: { color: C.primary, fontWeight: '700', fontSize: 12 },
  editBtn: {
    flexDirection: 'row', alignItems: 'center',
    borderRadius: RADIUS.sm, borderWidth: 1, borderColor: C.border,
    backgroundColor: C.white, paddingHorizontal: 16, paddingVertical: 8,
  },
  editBtnText: { fontSize: 13, fontWeight: '700', color: C.primary },

  section: { marginBottom: 20 },
  sectionTitle: { fontSize: 12, fontWeight: '700', color: C.text2, textTransform: 'uppercase', letterSpacing: 1, marginBottom: 10 },
  card: { backgroundColor: C.white, borderRadius: RADIUS.md, borderWidth: 1, borderColor: C.border, overflow: 'hidden' },

  row: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 16, paddingVertical: 14, borderBottomWidth: 1, borderBottomColor: C.border },
  rowIcon: { width: 32, height: 32, borderRadius: 10, backgroundColor: C.primaryLight, alignItems: 'center', justifyContent: 'center', marginRight: 12 },
  rowText: { flex: 1 },
  rowLabel: { fontSize: 11, color: C.text2, fontWeight: '600', textTransform: 'uppercase', letterSpacing: 0.5, marginBottom: 2 },
  rowValue: { fontSize: 14, fontWeight: '600', color: C.text },
  input: {
    fontSize: 14, fontWeight: '600', color: C.text,
    borderBottomWidth: 1, borderBottomColor: C.primary,
    paddingVertical: 4, paddingHorizontal: 0,
  },

  editActions: { flexDirection: 'row', gap: 10, marginBottom: 20 },
  saveBtn: {
    flex: 1, backgroundColor: C.primary, borderRadius: RADIUS.md,
    paddingVertical: 14, alignItems: 'center', justifyContent: 'center',
  },
  saveBtnText: { color: C.white, fontWeight: '700', fontSize: 15 },
  cancelBtn: {
    flex: 1, backgroundColor: C.white, borderRadius: RADIUS.md,
    paddingVertical: 14, alignItems: 'center', borderWidth: 1, borderColor: C.border,
  },
  cancelBtnText: { color: C.text, fontWeight: '700', fontSize: 15 },

  logoutBtn: {
    backgroundColor: C.white, borderRadius: RADIUS.md,
    flexDirection: 'row', alignItems: 'center', justifyContent: 'center',
    paddingVertical: 16, borderWidth: 1, borderColor: C.border,
  },
  logoutText: { color: C.text2, fontWeight: '700', fontSize: 15 },
});
