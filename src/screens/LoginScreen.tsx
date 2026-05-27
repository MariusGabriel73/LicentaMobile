import React, { useState } from 'react';
import {
  View, Text, TextInput, TouchableOpacity,
  StyleSheet, ActivityIndicator, KeyboardAvoidingView,
  Platform, StatusBar,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { login } from '../api/auth';
import { C } from '../theme';

interface Props { onLoginSuccess: () => void; }

export default function LoginScreen({ onLoginSuccess }: Props) {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [showPass, setShowPass] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleLogin = async () => {
    if (!username || !password) { setError('Completează toate câmpurile.'); return; }
    setError('');
    setLoading(true);
    try {
      await login(username, password);
      onLoginSuccess();
    } catch {
      setError('Utilizator sau parolă incorectă.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <KeyboardAvoidingView style={styles.root} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <StatusBar barStyle="dark-content" />

      {/* Top brand area */}
      <View style={styles.brandArea}>
        <View style={styles.logoCircle}>
          <Ionicons name="pulse" size={36} color={C.white} />
        </View>
        <Text style={styles.appName}>MedConnect</Text>
        <Text style={styles.tagline}>Sănătatea ta, la un tap distanță</Text>
      </View>

      {/* Form card */}
      <View style={styles.card}>
        <Text style={styles.cardTitle}>Bine ai venit</Text>
        <Text style={styles.cardSub}>Autentifică-te în contul tău</Text>

        {error ? (
          <View style={styles.errorBox}>
            <Ionicons name="alert-circle-outline" size={16} color={C.red} />
            <Text style={styles.errorText}>{error}</Text>
          </View>
        ) : null}

        <View style={styles.inputWrap}>
          <Ionicons name="person-outline" size={18} color={C.text2} style={styles.inputIcon} />
          <TextInput
            style={styles.input}
            placeholder="Utilizator"
            placeholderTextColor={C.text2}
            value={username}
            onChangeText={setUsername}
            autoCapitalize="none"
            autoCorrect={false}
          />
        </View>

        <View style={styles.inputWrap}>
          <Ionicons name="lock-closed-outline" size={18} color={C.text2} style={styles.inputIcon} />
          <TextInput
            style={[styles.input, { flex: 1 }]}
            placeholder="Parolă"
            placeholderTextColor={C.text2}
            value={password}
            onChangeText={setPassword}
            secureTextEntry={!showPass}
          />
          <TouchableOpacity onPress={() => setShowPass(v => !v)} hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}>
            <Ionicons name={showPass ? 'eye-off-outline' : 'eye-outline'} size={18} color={C.text2} />
          </TouchableOpacity>
        </View>

        <TouchableOpacity
          style={[styles.btn, loading && { opacity: 0.7 }]}
          onPress={handleLogin}
          disabled={loading}
          activeOpacity={0.85}
        >
          {loading
            ? <ActivityIndicator color={C.white} />
            : <Text style={styles.btnText}>Autentificare</Text>}
        </TouchableOpacity>
      </View>

      <Text style={styles.footer}>© 2026 MedConnect · Toate drepturile rezervate</Text>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: C.bg, justifyContent: 'center', paddingHorizontal: 24 },

  brandArea: { alignItems: 'center', marginBottom: 36 },
  logoCircle: {
    width: 76, height: 76, borderRadius: 38,
    backgroundColor: C.primary,
    alignItems: 'center', justifyContent: 'center',
    marginBottom: 16,
    shadowColor: C.primary, shadowOpacity: 0.35,
    shadowRadius: 16, shadowOffset: { width: 0, height: 8 },
    elevation: 8,
  },
  appName: { fontSize: 28, fontWeight: '800', color: C.text, letterSpacing: -0.5, marginBottom: 6 },
  tagline: { fontSize: 14, color: C.text2 },

  card: {
    backgroundColor: C.white,
    borderRadius: 20,
    padding: 24,
    shadowColor: C.text,
    shadowOpacity: 0.08,
    shadowRadius: 20,
    shadowOffset: { width: 0, height: 4 },
    elevation: 5,
  },
  cardTitle: { fontSize: 22, fontWeight: '800', color: C.text, marginBottom: 4 },
  cardSub: { fontSize: 14, color: C.text2, marginBottom: 20 },

  errorBox: {
    flexDirection: 'row', alignItems: 'center', gap: 8,
    backgroundColor: C.redLight, borderRadius: 10,
    paddingHorizontal: 12, paddingVertical: 10, marginBottom: 16,
  },
  errorText: { fontSize: 13, color: C.red, flex: 1 },

  inputWrap: {
    flexDirection: 'row', alignItems: 'center',
    backgroundColor: C.bg, borderRadius: 12,
    paddingHorizontal: 14, paddingVertical: 13,
    marginBottom: 12, borderWidth: 1, borderColor: C.border,
  },
  inputIcon: { marginRight: 10 },
  input: { flex: 1, fontSize: 15, color: C.text },

  btn: {
    backgroundColor: C.primary, borderRadius: 14,
    paddingVertical: 16, alignItems: 'center', marginTop: 8,
  },
  btnText: { color: C.white, fontSize: 16, fontWeight: '700' },

  footer: { textAlign: 'center', fontSize: 11, color: C.text2, marginTop: 32 },
});
