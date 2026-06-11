import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  View, Text, TouchableOpacity, StyleSheet, FlatList,
  TextInput, ActivityIndicator, Alert, ScrollView, KeyboardAvoidingView, Platform,
} from 'react-native';
import { useNavigation, useRoute } from '@react-navigation/native';
import { Ionicons } from '@expo/vector-icons';
import dayjs from 'dayjs';
import 'dayjs/locale/ro';
import isBetween from 'dayjs/plugin/isBetween';
import {
  getLocatii, getMediciFiltered, getProgrameMedic,
  getProgramariMedicZi, createAppointment, updateProgramare,
} from '../../api/entities';
import client from '../../api/client';
import { useAuth } from '../../context/AuthContext';
import type { ILocatie, IClinica, ISpecializare, IMedic, IProgram, IProgramare } from '../../types';

dayjs.locale('ro');
dayjs.extend(isBetween);

// ─── Design tokens ─────────────────────────────────────────────────────────
const BLUE = '#3b82f6';
const BLUE_LIGHT = '#eff6ff';
const BLUE_DARK = '#1d4ed8';
const TEXT = '#1e293b';
const TEXT_MUTED = '#64748b';
const BORDER = '#e2e8f0';
const BG = '#f8fafc';
const WHITE = '#ffffff';
const SUCCESS = '#22c55e';
const DANGER = '#ef4444';

const ZILE_SCURT = ['D', 'L', 'M', 'M', 'J', 'V', 'S'];
const LUNI = ['Ian', 'Feb', 'Mar', 'Apr', 'Mai', 'Iun', 'Iul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

// Acceptă atât EN cât și RO (backend-ul poate trimite oricare)
const EN_DAYS = ['SUNDAY', 'MONDAY', 'TUESDAY', 'WEDNESDAY', 'THURSDAY', 'FRIDAY', 'SATURDAY'];
const RO_DAYS = ['DUMINICA', 'LUNI', 'MARTI', 'MIERCURI', 'JOI', 'VINERI', 'SAMBATA'];

function normalizeDay(s: string): string {
  return (s || '').trim().toUpperCase()
    .replace(/[ĂÂÎȘŞȚŢ]/g, ch => ({ Ă:'A',Â:'A',Î:'I',Ș:'S',Ş:'S',Ț:'T',Ţ:'T' }[ch] || ch));
}

// Extrage HH:MM din ISO datetime — ora e stocată UTC dar reprezintă ora locală intenționată
function parseISOTime(iso: string): { hour: number; minute: number } {
  const m = (iso || '').match(/T(\d{2}):(\d{2})/);
  return m ? { hour: parseInt(m[1], 10), minute: parseInt(m[2], 10) } : { hour: 0, minute: 0 };
}

type Step = 1 | 2 | 3 | 4 | 5;

function getWeekDays(base: Date): Date[] {
  const days: Date[] = [];
  const mon = new Date(base);
  mon.setDate(mon.getDate() - ((mon.getDay() + 6) % 7));
  for (let i = 0; i < 7; i++) {
    const d = new Date(mon);
    d.setDate(mon.getDate() + i);
    days.push(d);
  }
  return days;
}

function generateSlots(programs: IProgram[], selectedDate: Date, existingAppointments: IProgramare[]): { time: string; iso: string; busy: boolean }[] {
  const dowIndex = selectedDate.getDay(); // 0=Duminică...6=Sâmbătă
  const keysForDay = new Set([EN_DAYS[dowIndex], RO_DAYS[dowIndex]]);

  const base = dayjs(selectedDate);

  // Intervalele orare pentru ziua selectată
  const intervals = programs
    .filter(p => {
      const key = normalizeDay(p.ziuaSaptamanii || '');
      return Array.from(keysForDay).some(k => key.includes(k));
    })
    .map(p => {
      const startT = parseISOTime(p.oraStart || '');
      const endT = parseISOTime(p.oraFinal || '');
      return {
        start: base.hour(startT.hour).minute(startT.minute).second(0).millisecond(0),
        end: base.hour(endT.hour).minute(endT.minute).second(0).millisecond(0),
      };
    });

  if (intervals.length === 0) return [];

  // Sloturi ocupate (non-ANULATE)
  const takenSet = new Set(
    existingAppointments
      .filter(a => a.status !== 'ANULATA' && a.dataProgramare)
      .map(a => dayjs(a.dataProgramare).second(0).millisecond(0).toISOString())
  );

  const now = dayjs();
  const slotsMap = new Map<string, { time: string; iso: string; busy: boolean }>();

  intervals.forEach(({ start, end }) => {
    let cursor = start.clone();
    while (cursor.isBefore(end)) {
      const iso = cursor.toISOString();
      if (!slotsMap.has(iso)) {
        slotsMap.set(iso, {
          time: cursor.format('HH:mm'),
          iso,
          busy: cursor.isBefore(now) || takenSet.has(iso),
        });
      }
      cursor = cursor.add(30, 'minute');
    }
  });

  return Array.from(slotsMap.values()).sort((a, b) => (a.iso < b.iso ? -1 : 1));
}

export default function NouaProgramareScreen() {
  const navigation = useNavigation<any>();
  const route = useRoute<any>();
  const { pacient } = useAuth();

  const rescheduleId: number | undefined = route.params?.rescheduleId;
  const prefill = route.params?.prefill as { locatieId?: number; clinicaId?: number; medicId?: number } | undefined;

  // ── Wizard state ──────────────────────────────────────────────────────────
  const [step, setStep] = useState<Step>(1);

  // Step 1 — Locație
  const [locatii, setLocatii] = useState<ILocatie[]>([]);
  const [selectedLocatie, setSelectedLocatie] = useState<ILocatie | null>(null);

  // Step 2 — Clinică
  const [clinici, setClinici] = useState<IClinica[]>([]);
  const [selectedClinica, setSelectedClinica] = useState<IClinica | null>(null);
  const [loadingClinici, setLoadingClinici] = useState(false);

  // Step 3 — Specializare
  const [specializari, setSpecializari] = useState<ISpecializare[]>([]);
  const [selectedSpecializare, setSelectedSpecializare] = useState<ISpecializare | null>(null);
  const [loadingSpec, setLoadingSpec] = useState(false);

  // Step 4 — Medic
  const [medici, setMedici] = useState<IMedic[]>([]);
  const [selectedMedic, setSelectedMedic] = useState<IMedic | null>(null);
  const [loadingMedici, setLoadingMedici] = useState(false);

  // Step 5 — Dată & slot
  const [weekDays, setWeekDays] = useState<Date[]>(getWeekDays(new Date()));
  const [selectedDate, setSelectedDate] = useState<Date>(new Date());
  const [programe, setPrograme] = useState<IProgram[]>([]);
  const [slots, setSlots] = useState<{ time: string; iso: string; busy: boolean }[]>([]);
  const [selectedSlot, setSelectedSlot] = useState<{ time: string; iso: string } | null>(null);
  const [observatii, setObservatii] = useState('');
  const [loadingSlots, setLoadingSlots] = useState(false);
  const [saving, setSaving] = useState(false);

  // ── Initial loads ─────────────────────────────────────────────────────────
  useEffect(() => {
    // Reschedule: toate datele sunt cunoscute — încarcă în paralel și sari la pasul 5
    if (rescheduleId && prefill?.locatieId && prefill?.clinicaId && prefill?.medicId) {
      Promise.all([
        getLocatii(),
        client.get<IClinica[]>('/api/clinicas', { params: { locatieId: prefill.locatieId, size: 1000 } }),
        getMediciFiltered({ clinicaId: prefill.clinicaId }),
      ]).then(([locatiiData, cliniciRes, mediciData]) => {
        const loc  = locatiiData.find(l => l.id === prefill.locatieId) ?? null;
        const clin = cliniciRes.data.find((c: IClinica) => c.id === prefill.clinicaId) ?? null;
        const med  = mediciData.find(m => m.id === prefill.medicId) ?? null;
        setLocatii(locatiiData);
        setClinici(cliniciRes.data);
        setMedici(mediciData);
        if (loc)  setSelectedLocatie(loc);
        if (clin) setSelectedClinica(clin);
        if (med)  setSelectedMedic(med);
        setStep(5);
      }).catch(() => {});
      return;
    }

    getLocatii().then(data => {
      setLocatii(data);
      if (prefill?.locatieId) {
        const found = data.find(l => l.id === prefill.locatieId);
        if (found) { setSelectedLocatie(found); setStep(2); }
      }
    }).catch(() => {});
  }, []);

  // Step 2: load clinici by locatie
  useEffect(() => {
    if (!selectedLocatie?.id) return;
    setLoadingClinici(true);
    setClinici([]);
    setSelectedClinica(null);
    client.get<IClinica[]>('/api/clinicas', { params: { 'locatieId': selectedLocatie.id, size: 1000 } })
      .then(r => {
        setClinici(r.data);
        if (prefill?.clinicaId) {
          const found = r.data.find((c: IClinica) => c.id === prefill.clinicaId);
          if (found) { setSelectedClinica(found); }
        }
      })
      .catch(() => {})
      .finally(() => setLoadingClinici(false));
  }, [selectedLocatie?.id]);

  // Step 3: load medici per clinica → extract unique sectii
  useEffect(() => {
    if (!selectedClinica?.id) return;
    setLoadingSpec(true);
    setSpecializari([]);
    setSelectedSpecializare(null);
    getMediciFiltered({ clinicaId: selectedClinica.id })
      .then(data => {
        const specMap = new Map<number, ISpecializare>();
        data.forEach(m => {
          if (m.sectie?.id && !specMap.has(m.sectie.id)) {
            specMap.set(m.sectie.id, m.sectie);
          }
        });
        setSpecializari(Array.from(specMap.values()));
      })
      .catch(() => {})
      .finally(() => setLoadingSpec(false));
  }, [selectedClinica?.id]);

  // Step 4: load medici filtrati dupa clinica + sectie
  useEffect(() => {
    if (!selectedClinica?.id || !selectedSpecializare?.id) return;
    setLoadingMedici(true);
    setMedici([]);
    setSelectedMedic(null);
    getMediciFiltered({ clinicaId: selectedClinica.id, sectieId: selectedSpecializare.id })
      .then(data => {
        setMedici(data);
        if (prefill?.medicId) {
          const found = data.find(m => m.id === prefill.medicId);
          if (found) setSelectedMedic(found);
        }
      })
      .catch(() => {})
      .finally(() => setLoadingMedici(false));
  }, [selectedClinica?.id, selectedSpecializare?.id]);

  // Step 5: load programe + generate slots
  const loadSlots = useCallback(async () => {
    if (!selectedMedic?.id || !selectedLocatie?.id) return;
    setLoadingSlots(true);
    setSlots([]);
    setSelectedSlot(null as any);
    try {
      const [progs, existing] = await Promise.all([
        getProgrameMedic(selectedMedic.id, selectedLocatie.id),
        getProgramariMedicZi(
          selectedMedic.id,
          dayjs(selectedDate).startOf('day').toISOString(),
          dayjs(selectedDate).endOf('day').toISOString(),
        ),
      ]);
      setPrograme(progs);
      setSlots(generateSlots(progs, selectedDate, existing));
    } catch {}
    finally { setLoadingSlots(false); }
  }, [selectedMedic?.id, selectedLocatie?.id, selectedDate]);

  useEffect(() => {
    if (step === 5) loadSlots();
  }, [step, selectedDate, loadSlots]);

  // ── Navigation helpers ────────────────────────────────────────────────────
  const goBack = () => {
    if (step === 1) { navigation.goBack(); return; }
    setStep((s) => (s - 1) as Step);
  };

  const goNext = () => setStep((s) => (s + 1) as Step);

  const canNext = () => {
    if (step === 1) return !!selectedLocatie;
    if (step === 2) return !!selectedClinica;
    if (step === 3) return !!selectedSpecializare;
    if (step === 4) return !!selectedMedic;
    return false;
  };

  // ── Submit ────────────────────────────────────────────────────────────────
  const handleSubmit = async () => {
    if (!selectedSlot || !selectedMedic?.id || !selectedClinica?.id || !pacient?.id) {
      Alert.alert('Eroare', 'Selectează un slot orar disponibil.');
      return;
    }
    setSaving(true);
    try {
      const dateTime = selectedSlot.iso;

      const payload: IProgramare = {
        dataProgramare: dateTime,
        status: 'ACTIVA',
        observatii,
        pacientId: pacient.id,
        medicId: selectedMedic.id,
        clinicaId: selectedClinica.id,
      };

      if (rescheduleId) {
        await updateProgramare(rescheduleId, { ...payload, id: rescheduleId });
        Alert.alert('Succes!', 'Programarea a fost reprogramată cu succes.', [
          { text: 'OK', onPress: () => navigation.goBack() },
        ]);
      } else {
        await createAppointment(payload);
        Alert.alert('Succes!', 'Programarea a fost înregistrată cu succes.', [
          { text: 'OK', onPress: () => navigation.goBack() },
        ]);
      }
    } catch {
      Alert.alert('Eroare', 'Nu s-a putut crea programarea. Încearcă din nou.');
    } finally {
      setSaving(false);
    }
  };

  const STEP_LABELS = ['Locație', 'Clinică', 'Specializare', 'Medic', 'Dată & orar'];

  return (
    <View style={styles.root}>
      {/* ── Header wizard ── */}
      <View style={styles.wizardHeader}>
        <TouchableOpacity onPress={goBack} style={styles.backBtn} hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}>
          <Text style={styles.backText}>‹ Înapoi</Text>
        </TouchableOpacity>
        <Text style={styles.stepTitle}>{STEP_LABELS[step - 1]}</Text>
        <View style={{ width: 70 }} />
      </View>

      {/* ── Progress bar ── */}
      <View style={styles.progressRow}>
        {([1, 2, 3, 4, 5] as Step[]).map((s, i) => (
          <React.Fragment key={s}>
            <View style={[styles.progressCircle, step >= s && styles.progressCircleActive]}>
              {step > s ? (
                <Text style={styles.progressCheck}>✓</Text>
              ) : (
                <Text style={[styles.progressNum, step >= s && styles.progressNumActive]}>{s}</Text>
              )}
            </View>
            {i < 4 && <View style={[styles.progressLine, step > s && styles.progressLineActive]} />}
          </React.Fragment>
        ))}
      </View>
      <Text style={styles.progressLabel}>Pas {step} din 5 — {STEP_LABELS[step - 1]}</Text>

      {/* ── Step content ── */}
      <View style={{ flex: 1 }}>
        {step === 1 && (
          <StepLocatie
            locatii={locatii}
            selected={selectedLocatie}
            onSelect={loc => { setSelectedLocatie(loc); }}
          />
        )}
        {step === 2 && (
          <StepClinica
            clinici={clinici}
            loading={loadingClinici}
            selected={selectedClinica}
            onSelect={c => setSelectedClinica(c)}
          />
        )}
        {step === 3 && (
          <StepSpecializare
            specializari={specializari}
            loading={loadingSpec}
            selected={selectedSpecializare}
            onSelect={s => setSelectedSpecializare(s)}
          />
        )}
        {step === 4 && (
          <StepMedic
            medici={medici}
            loading={loadingMedici}
            selected={selectedMedic}
            onSelect={m => setSelectedMedic(m)}
          />
        )}
        {step === 5 && (
          <StepDataSlot
            weekDays={weekDays}
            selectedDate={selectedDate}
            slots={slots}
            selectedSlot={selectedSlot}
            observatii={observatii}
            loadingSlots={loadingSlots}
            saving={saving}
            onPrevWeek={() => {
              const prev = new Date(weekDays[0]);
              prev.setDate(prev.getDate() - 7);
              const days = getWeekDays(prev);
              setWeekDays(days);
              setSelectedDate(days[0]);
            }}
            onNextWeek={() => {
              const next = new Date(weekDays[6]);
              next.setDate(next.getDate() + 1);
              const days = getWeekDays(next);
              setWeekDays(days);
              setSelectedDate(days[0]);
            }}
            onSelectDay={d => { setSelectedDate(d); setSelectedSlot(null); }}
            onSelectSlot={s => setSelectedSlot(s)}
            onObservatiiChange={setObservatii}
            onSubmit={handleSubmit}
          />
        )}
      </View>

      {/* ── Next button (steps 1–4) ── */}
      {step < 5 && (
        <View style={styles.nextContainer}>
          <TouchableOpacity
            style={[styles.nextBtn, !canNext() && styles.nextBtnDisabled]}
            onPress={goNext}
            disabled={!canNext()}
            activeOpacity={0.85}
          >
            <Text style={styles.nextBtnText}>
              {step === 4 ? 'Alege data și ora →' : 'Continuă →'}
            </Text>
          </TouchableOpacity>
        </View>
      )}
    </View>
  );
}

// ─── Step 1: Locație ─────────────────────────────────────────────────────────
function StepLocatie({ locatii, selected, onSelect }: {
  locatii: ILocatie[];
  selected: ILocatie | null;
  onSelect: (l: ILocatie) => void;
}) {
  if (locatii.length === 0) {
    return <View style={stepStyles.center}><ActivityIndicator color={BLUE} size="large" /></View>;
  }
  return (
    <FlatList
      data={locatii}
      keyExtractor={item => String(item.id)}
      contentContainerStyle={stepStyles.list}
      ListHeaderComponent={<Text style={stepStyles.hint}>Selectează orașul în care dorești programarea</Text>}
      renderItem={({ item }) => {
        const sel = selected?.id === item.id;
        return (
          <TouchableOpacity
            style={[stepStyles.selCard, sel && stepStyles.selCardActive]}
            onPress={() => onSelect(item)}
            activeOpacity={0.8}
          >
            <View style={stepStyles.selCardLeft}>
              <Text style={[stepStyles.selCardTitle, sel && stepStyles.selCardTitleActive]}>
                {item.oras ?? 'Oraș necunoscut'}
              </Text>
            </View>
            {sel && <Text style={stepStyles.checkmark}>✓</Text>}
          </TouchableOpacity>
        );
      }}
    />
  );
}

// ─── Step 2: Clinică ──────────────────────────────────────────────────────────
function StepClinica({ clinici, loading, selected, onSelect }: {
  clinici: IClinica[];
  loading: boolean;
  selected: IClinica | null;
  onSelect: (c: IClinica) => void;
}) {
  if (loading) return <View style={stepStyles.center}><ActivityIndicator color={BLUE} size="large" /></View>;
  if (!loading && clinici.length === 0) {
    return <View style={stepStyles.center}><Text style={stepStyles.emptyMsg}>Nicio clinică disponibilă în această locație.</Text></View>;
  }
  return (
    <FlatList
      data={clinici}
      keyExtractor={item => String(item.id)}
      contentContainerStyle={stepStyles.list}
      ListHeaderComponent={<Text style={stepStyles.hint}>Selectează clinica dorită</Text>}
      renderItem={({ item }) => {
        const sel = selected?.id === item.id;
        return (
          <TouchableOpacity
            style={[stepStyles.selCard, sel && stepStyles.selCardActive]}
            onPress={() => onSelect(item)}
            activeOpacity={0.8}
          >
            <View style={stepStyles.selCardLeft}>
              <Text style={[stepStyles.selCardTitle, sel && stepStyles.selCardTitleActive]}>
                {item.nume ?? 'Clinică'}
              </Text>
              {item.telefon ? (
                <View style={stepStyles.infoRow}>
                  <Ionicons name="call-outline" size={12} color={sel ? BLUE : TEXT_MUTED} style={stepStyles.infoIcon} />
                  <Text style={[stepStyles.selCardSub, sel && stepStyles.selCardSubActive]}>{item.telefon}</Text>
                </View>
              ) : null}
              {item.email ? (
                <View style={stepStyles.infoRow}>
                  <Ionicons name="mail-outline" size={12} color={sel ? BLUE : TEXT_MUTED} style={stepStyles.infoIcon} />
                  <Text style={[stepStyles.selCardSub, sel && stepStyles.selCardSubActive]}>{item.email}</Text>
                </View>
              ) : null}
              {item.locatie?.adresa ? (
                <View style={stepStyles.infoRow}>
                  <Ionicons name="location-outline" size={12} color={sel ? BLUE : TEXT_MUTED} style={stepStyles.infoIcon} />
                  <Text style={[stepStyles.selCardSub, sel && stepStyles.selCardSubActive]}>{item.locatie.adresa}</Text>
                </View>
              ) : null}
            </View>
            {sel && <Text style={stepStyles.checkmark}>✓</Text>}
          </TouchableOpacity>
        );
      }}
    />
  );
}

// ─── Step 3: Specializare ────────────────────────────────────────────────────
function StepSpecializare({ specializari, loading, selected, onSelect }: {
  specializari: ISpecializare[];
  loading: boolean;
  selected: ISpecializare | null;
  onSelect: (s: ISpecializare) => void;
}) {
  if (loading) return <View style={stepStyles.center}><ActivityIndicator color={BLUE} size="large" /></View>;
  if (!loading && specializari.length === 0) {
    return <View style={stepStyles.center}><Text style={stepStyles.emptyMsg}>Nicio specializare disponibilă în această clinică.</Text></View>;
  }
  return (
    <FlatList
      data={specializari}
      keyExtractor={item => String(item.id)}
      contentContainerStyle={stepStyles.list}
      ListHeaderComponent={<Text style={stepStyles.hint}>Selectează specialitatea medicală dorită</Text>}
      renderItem={({ item }) => {
        const sel = selected?.id === item.id;
        return (
          <TouchableOpacity
            style={[stepStyles.selCard, sel && stepStyles.selCardActive]}
            onPress={() => onSelect(item)}
            activeOpacity={0.8}
          >
            <View style={stepStyles.selCardLeft}>
              <Text style={[stepStyles.selCardTitle, sel && stepStyles.selCardTitleActive]}>
                {item.nume ?? 'Specializare'}
              </Text>
            </View>
            {sel && <Text style={stepStyles.checkmark}>✓</Text>}
          </TouchableOpacity>
        );
      }}
    />
  );
}

// ─── Step 4: Medic ───────────────────────────────────────────────────────────
function StepMedic({ medici, loading, selected, onSelect }: {
  medici: IMedic[];
  loading: boolean;
  selected: IMedic | null;
  onSelect: (m: IMedic) => void;
}) {
  if (loading) return <View style={stepStyles.center}><ActivityIndicator color={BLUE} size="large" /></View>;
  if (!loading && medici.length === 0) {
    return <View style={stepStyles.center}><Text style={stepStyles.emptyMsg}>Niciun medic disponibil pentru această specializare.</Text></View>;
  }
  return (
    <FlatList
      data={medici}
      keyExtractor={item => String(item.id)}
      contentContainerStyle={stepStyles.list}
      ListHeaderComponent={<Text style={stepStyles.hint}>Selectează medicul dorit</Text>}
      renderItem={({ item }) => {
        const sel = selected?.id === item.id;
        const numeMedic = item.user
          ? `Dr. ${item.user.lastName ?? ''} ${item.user.firstName ?? ''}`.trim()
          : item.gradProfesional ? `Dr. ${item.gradProfesional}` : 'Medic';
        const initiale = item.user?.lastName?.[0]?.toUpperCase() ?? item.user?.firstName?.[0]?.toUpperCase() ?? 'M';
        return (
          <TouchableOpacity
            style={[stepStyles.medicCard, sel && stepStyles.selCardActive]}
            onPress={() => onSelect(item)}
            activeOpacity={0.8}
          >
            <View style={[stepStyles.medicAvatar, sel && stepStyles.medicAvatarActive]}>
              <Text style={stepStyles.medicAvatarText}>{initiale}</Text>
            </View>
            <View style={stepStyles.selCardLeft}>
              <Text style={[stepStyles.selCardTitle, sel && stepStyles.selCardTitleActive]}>
                {numeMedic}
              </Text>
              {item.gradProfesional ? (
                <Text style={[stepStyles.selCardSub, sel && stepStyles.selCardSubActive]}>
                  {item.gradProfesional}
                </Text>
              ) : null}
              {item.sectie?.nume ? (
                <Text style={[stepStyles.selCardSub, sel && stepStyles.selCardSubActive]}>
                  {item.sectie.nume}
                </Text>
              ) : null}
            </View>
            <View style={{ alignItems: 'flex-end', gap: 4 }}>
              {typeof item.disponibil === 'boolean' && (
                <View style={[stepStyles.disponibilBadge, item.disponibil ? stepStyles.disponibilActive : stepStyles.disponibilInactiv]}>
                  <Text style={stepStyles.disponibilText}>{item.disponibil ? 'Disponibil' : 'Indisponibil'}</Text>
                </View>
              )}
              {sel && <Text style={stepStyles.checkmark}>✓</Text>}
            </View>
          </TouchableOpacity>
        );
      }}
    />
  );
}

// ─── Step 5: Dată & Slot ─────────────────────────────────────────────────────
function StepDataSlot({
  weekDays, selectedDate, slots, selectedSlot, observatii,
  loadingSlots, saving,
  onPrevWeek, onNextWeek, onSelectDay, onSelectSlot, onObservatiiChange, onSubmit,
}: {
  weekDays: Date[];
  selectedDate: Date;
  slots: { time: string; iso: string; busy: boolean }[];
  selectedSlot: { time: string; iso: string } | null;
  observatii: string;
  loadingSlots: boolean;
  saving: boolean;
  onPrevWeek: () => void;
  onNextWeek: () => void;
  onSelectDay: (d: Date) => void;
  onSelectSlot: (s: { time: string; iso: string }) => void;
  onObservatiiChange: (t: string) => void;
  onSubmit: () => void;
}) {
  const isToday = (d: Date) => d.toDateString() === new Date().toDateString();
  const isSelected = (d: Date) => d.toDateString() === selectedDate.toDateString();

  return (
    <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <ScrollView contentContainerStyle={stepStyles.list} keyboardShouldPersistTaps="handled">
        {/* Mini calendar */}
        <View style={slotStyles.calCard}>
          <View style={slotStyles.calHeader}>
            <TouchableOpacity onPress={onPrevWeek} hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}>
              <Text style={slotStyles.navChev}>‹</Text>
            </TouchableOpacity>
            <Text style={slotStyles.monthLbl}>
              {['Ian','Feb','Mar','Apr','Mai','Iun','Iul','Aug','Sep','Oct','Nov','Dec'][weekDays[0]?.getMonth()]} {weekDays[0]?.getFullYear()}
            </Text>
            <TouchableOpacity onPress={onNextWeek} hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}>
              <Text style={slotStyles.navChev}>›</Text>
            </TouchableOpacity>
          </View>
          <View style={slotStyles.weekRow}>
            {weekDays.map((day, i) => {
              const sel = isSelected(day);
              const tod = isToday(day);
              return (
                <TouchableOpacity
                  key={i}
                  style={[slotStyles.dayCell, sel && slotStyles.dayCellSel, !sel && tod && slotStyles.dayCellToday]}
                  onPress={() => onSelectDay(day)}
                  activeOpacity={0.75}
                >
                  <Text style={[slotStyles.dayLbl, sel && slotStyles.dayLblSel, !sel && tod && slotStyles.dayLblToday]}>
                    {['D','L','M','M','J','V','S'][day.getDay()]}
                  </Text>
                  <Text style={[slotStyles.dayNum, sel && slotStyles.dayNumSel, !sel && tod && slotStyles.dayNumToday]}>
                    {day.getDate()}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </View>
        </View>

        {/* Slots grid */}
        <Text style={stepStyles.hint}>
          Sloturi disponibile — {dayjs(selectedDate).format('dddd, D MMMM YYYY').replace(/^\w/, c => c.toUpperCase())}
        </Text>

        {loadingSlots ? (
          <View style={stepStyles.center}><ActivityIndicator color={BLUE} size="large" /></View>
        ) : slots.length === 0 ? (
          <View style={slotStyles.noSlots}>
            <Text style={slotStyles.noSlotsIcon}>🗓️</Text>
            <Text style={slotStyles.noSlotsText}>Medicul nu are program în această zi.</Text>
            <Text style={slotStyles.noSlotsSub}>Selectează o altă dată.</Text>
          </View>
        ) : (
          <View style={slotStyles.slotsGrid}>
            {slots.map(slot => {
              const isSel = selectedSlot?.iso === slot.iso;
              return (
                <TouchableOpacity
                  key={slot.iso}
                  style={[
                    slotStyles.slotBtn,
                    slot.busy && slotStyles.slotBusy,
                    isSel && slotStyles.slotSelected,
                  ]}
                  onPress={() => !slot.busy && onSelectSlot(slot)}
                  disabled={slot.busy}
                  activeOpacity={slot.busy ? 1 : 0.75}
                >
                  <Text style={[
                    slotStyles.slotText,
                    slot.busy && slotStyles.slotTextBusy,
                    isSel && slotStyles.slotTextSel,
                  ]}>
                    {slot.time}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </View>
        )}

        {/* Observatii */}
        <Text style={[stepStyles.hint, { marginTop: 20 }]}>Observații (opțional)</Text>
        <TextInput
          style={slotStyles.obsInput}
          value={observatii}
          onChangeText={onObservatiiChange}
          multiline
          numberOfLines={3}
          placeholder="Ex: alergii cunoscute, simptome..."
          placeholderTextColor={TEXT_MUTED}
        />

        {/* Submit */}
        <TouchableOpacity
          style={[slotStyles.submitBtn, (!selectedSlot?.iso || saving) && slotStyles.submitBtnDisabled]}
          onPress={onSubmit}
          disabled={!selectedSlot?.iso || saving}
          activeOpacity={0.85}
        >
          {saving ? (
            <ActivityIndicator color={WHITE} />
          ) : (
            <Text style={slotStyles.submitText}>Programează</Text>
          )}
        </TouchableOpacity>

        <View style={{ height: 80 }} />
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

// ─── Styles ──────────────────────────────────────────────────────────────────
const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: BG },

  // Wizard header
  wizardHeader: {
    flexDirection: 'row', alignItems: 'center',
    paddingHorizontal: 16, paddingTop: 12, paddingBottom: 8,
    backgroundColor: WHITE,
    borderBottomWidth: 1, borderBottomColor: BORDER,
  },
  backBtn: { width: 70 },
  backText: { fontSize: 15, color: BLUE, fontWeight: '600' },
  stepTitle: { flex: 1, textAlign: 'center', fontSize: 16, fontWeight: '700', color: TEXT },

  // Progress
  progressRow: {
    flexDirection: 'row', alignItems: 'center',
    justifyContent: 'center', paddingVertical: 16,
    paddingHorizontal: 20, backgroundColor: WHITE,
  },
  progressCircle: {
    width: 32, height: 32, borderRadius: 16,
    backgroundColor: BORDER,
    alignItems: 'center', justifyContent: 'center',
  },
  progressCircleActive: { backgroundColor: BLUE },
  progressNum: { fontSize: 13, fontWeight: '700', color: TEXT_MUTED },
  progressNumActive: { color: WHITE },
  progressCheck: { fontSize: 14, fontWeight: '800', color: WHITE },
  progressLine: { flex: 1, height: 2, backgroundColor: BORDER, marginHorizontal: 4 },
  progressLineActive: { backgroundColor: BLUE },
  progressLabel: {
    textAlign: 'center', fontSize: 12, fontWeight: '600',
    color: TEXT_MUTED, backgroundColor: WHITE,
    paddingBottom: 12, marginBottom: 0,
  },

  // Next button
  nextContainer: {
    padding: 16, paddingBottom: 28,
    backgroundColor: WHITE, borderTopWidth: 1, borderTopColor: BORDER,
  },
  nextBtn: {
    backgroundColor: BLUE, borderRadius: 14,
    paddingVertical: 15, alignItems: 'center',
    shadowColor: BLUE, shadowOpacity: 0.3,
    shadowRadius: 10, shadowOffset: { width: 0, height: 4 },
    elevation: 5,
  },
  nextBtnDisabled: { backgroundColor: '#cbd5e1', shadowOpacity: 0 },
  nextBtnText: { color: WHITE, fontSize: 16, fontWeight: '800' },
});

const stepStyles = StyleSheet.create({
  list: { padding: 16, paddingBottom: 24 },
  center: { flex: 1, justifyContent: 'center', alignItems: 'center', paddingTop: 60 },
  hint: { fontSize: 13, color: TEXT_MUTED, marginBottom: 14, lineHeight: 20 },
  emptyMsg: { fontSize: 15, color: TEXT_MUTED, textAlign: 'center', lineHeight: 24, paddingHorizontal: 24 },

  selCard: {
    backgroundColor: WHITE, borderRadius: 14,
    padding: 16, marginBottom: 10,
    flexDirection: 'row', alignItems: 'center',
    borderWidth: 2, borderColor: BORDER,
    shadowColor: '#000', shadowOpacity: 0.04,
    shadowRadius: 6, shadowOffset: { width: 0, height: 2 },
    elevation: 2,
  },
  selCardActive: { borderColor: BLUE, backgroundColor: BLUE_LIGHT },
  selCardLeft: { flex: 1 },
  selCardTitle: { fontSize: 15, fontWeight: '700', color: TEXT },
  selCardTitleActive: { color: BLUE_DARK },
  selCardSub: { fontSize: 12, color: TEXT_MUTED, marginTop: 1 },
  selCardSubActive: { color: BLUE },
  checkmark: { fontSize: 20, color: BLUE, fontWeight: '800', marginLeft: 12 },
  infoRow: { flexDirection: 'row', alignItems: 'center', marginTop: 4 },
  infoIcon: { marginRight: 5 },

  medicCard: {
    backgroundColor: WHITE, borderRadius: 14,
    padding: 14, marginBottom: 10,
    flexDirection: 'row', alignItems: 'center', gap: 12,
    borderWidth: 2, borderColor: BORDER,
    shadowColor: '#000', shadowOpacity: 0.04,
    shadowRadius: 6, shadowOffset: { width: 0, height: 2 },
    elevation: 2,
  },
  medicAvatar: {
    width: 48, height: 48, borderRadius: 24,
    backgroundColor: BLUE_LIGHT,
    alignItems: 'center', justifyContent: 'center',
    flexShrink: 0,
  },
  medicAvatarActive: { backgroundColor: BLUE },
  medicAvatarText: { fontSize: 20, fontWeight: '800', color: BLUE },

  disponibilBadge: { borderRadius: 99, paddingHorizontal: 8, paddingVertical: 3 },
  disponibilActive: { backgroundColor: '#d1fae5' },
  disponibilInactiv: { backgroundColor: '#fee2e2' },
  disponibilText: { fontSize: 11, fontWeight: '700', color: '#065f46' },
});

const slotStyles = StyleSheet.create({
  calCard: {
    backgroundColor: WHITE, borderRadius: 16,
    paddingTop: 14, paddingBottom: 10, marginBottom: 20,
    shadowColor: '#000', shadowOpacity: 0.05,
    shadowRadius: 6, shadowOffset: { width: 0, height: 2 },
    elevation: 2,
  },
  calHeader: {
    flexDirection: 'row', alignItems: 'center',
    justifyContent: 'space-between', paddingHorizontal: 14, marginBottom: 12,
  },
  monthLbl: { fontSize: 15, fontWeight: '700', color: TEXT },
  navChev: { fontSize: 26, color: BLUE, fontWeight: '700', lineHeight: 30 },
  weekRow: { flexDirection: 'row', paddingHorizontal: 4 },
  dayCell: { flex: 1, alignItems: 'center', paddingVertical: 8, borderRadius: 12, marginHorizontal: 1 },
  dayCellSel: { backgroundColor: BLUE },
  dayCellToday: { backgroundColor: BLUE_LIGHT },
  dayLbl: { fontSize: 10, color: TEXT_MUTED, fontWeight: '600', marginBottom: 4, textTransform: 'uppercase' },
  dayLblSel: { color: 'rgba(255,255,255,0.8)' },
  dayLblToday: { color: BLUE },
  dayNum: { fontSize: 15, fontWeight: '700', color: TEXT },
  dayNumSel: { color: WHITE },
  dayNumToday: { color: BLUE },

  slotsGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10, marginBottom: 10 },
  slotBtn: {
    width: '22%', paddingVertical: 12,
    borderRadius: 10, borderWidth: 2, borderColor: BLUE,
    alignItems: 'center',
    backgroundColor: WHITE,
  },
  slotBusy: { borderColor: BORDER, backgroundColor: '#f1f5f9' },
  slotSelected: { backgroundColor: BLUE },
  slotText: { fontSize: 13, fontWeight: '700', color: BLUE },
  slotTextBusy: { color: TEXT_MUTED },
  slotTextSel: { color: WHITE },

  noSlots: { alignItems: 'center', paddingVertical: 32 },
  noSlotsIcon: { fontSize: 40, marginBottom: 12 },
  noSlotsText: { fontSize: 15, fontWeight: '600', color: TEXT, marginBottom: 6 },
  noSlotsSub: { fontSize: 13, color: TEXT_MUTED },

  obsInput: {
    backgroundColor: WHITE, borderRadius: 12,
    borderWidth: 1, borderColor: BORDER,
    padding: 14, fontSize: 14, color: TEXT,
    minHeight: 90, textAlignVertical: 'top',
    marginBottom: 20,
  },

  submitBtn: {
    backgroundColor: BLUE, borderRadius: 16,
    paddingVertical: 17, alignItems: 'center',
    shadowColor: BLUE, shadowOpacity: 0.35,
    shadowRadius: 12, shadowOffset: { width: 0, height: 5 },
    elevation: 6,
  },
  submitBtnDisabled: { backgroundColor: '#cbd5e1', shadowOpacity: 0 },
  submitText: { color: WHITE, fontSize: 17, fontWeight: '800' },
});
