import { useEffect, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  TextInput,
  KeyboardAvoidingView,
  Platform,
  ActivityIndicator,
  Alert,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useLocalSearchParams, useRouter, Stack } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import {
  colors,
  spacing,
  fontSizes,
  touchTarget,
  VEHICLE_TYPES,
  RESULTS,
  SCOPE_OPTIONS,
} from '../../src/theme';
import { api, Place } from '../../src/api';

function nowHHMM(): string {
  const d = new Date();
  return `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
}

function normalizeTime(input: string): string {
  // Accept '930', '9:30', '0930' -> 'HH:MM' best-effort
  const digits = input.replace(/[^0-9]/g, '');
  if (digits.length === 3) return `0${digits[0]}:${digits.slice(1)}`;
  if (digits.length === 4) return `${digits.slice(0, 2)}:${digits.slice(2)}`;
  return input;
}

export default function NewRecord() {
  const { placeId } = useLocalSearchParams<{ placeId: string }>();
  const router = useRouter();

  const [place, setPlace] = useState<Place | null>(null);
  const [officers, setOfficers] = useState<string[]>([]);
  const [loadingCtx, setLoadingCtx] = useState(true);

  const [ecv, setEcv] = useState('');
  const [vehicleType, setVehicleType] = useState<string>('osobne');
  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [scopeItems, setScopeItems] = useState<string[]>([]);
  const [result, setResult] = useState<string>('Negativne');
  const [startTime, setStartTime] = useState(nowHHMM());
  const [endTime, setEndTime] = useState('');
  const [stoppedBy, setStoppedBy] = useState('');
  const [controlledByList, setControlledByList] = useState<string[]>([]);

  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    (async () => {
      if (!placeId) return;
      try {
        const p = await api.getPlace(placeId);
        setPlace(p);
        // Load shift to get officers for quick-pick
        const shift = await api.getShift(p.shift_id);
        const off = shift.officers.filter((o) => o.trim().length > 0);
        setOfficers(off);
        if (off.length > 0) {
          setStoppedBy(off[0]);
          setControlledByList([off[0]]);
        }
      } catch (e: any) {
        Alert.alert('Chyba', e?.message ?? 'Nepodarilo sa načítať kontext.');
      } finally {
        setLoadingCtx(false);
      }
    })();
  }, [placeId]);

  async function submit() {
    const cleanEcv = ecv.trim().toUpperCase();
    if (!cleanEcv) return Alert.alert('Chýba EČV', 'Zadaj evidenčné číslo vozidla.');
    if (!firstName.trim() || !lastName.trim())
      return Alert.alert('Chýbajú údaje', 'Zadaj meno a priezvisko vodiča.');
    if (!stoppedBy.trim() || controlledByList.length === 0)
      return Alert.alert('Chýbajú údaje', 'Vyber kto zastavil a aspoň jedného kto kontroloval.');

    try {
      setSubmitting(true);
      await api.addRecord(placeId!, {
        ecv: cleanEcv,
        vehicle_type: vehicleType,
        driver_first_name: firstName.trim(),
        driver_last_name: lastName.trim(),
        scope: scopeItems.join(', '),
        result,
        start_time: normalizeTime(startTime) || startTime,
        end_time: normalizeTime(endTime) || endTime,
        stopped_by: stoppedBy.trim(),
        controlled_by: controlledByList.join(', '),
      });
      router.back();
    } catch (e: any) {
      Alert.alert('Chyba', e?.message ?? 'Nepodarilo sa pridať záznam.');
    } finally {
      setSubmitting(false);
    }
  }

  if (loadingCtx) {
    return (
      <SafeAreaView style={styles.safe}>
        <Stack.Screen options={{ title: 'NOVÝ ZÁZNAM' }} />
        <View style={styles.center}>
          <ActivityIndicator color={colors.text} size="large" />
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.safe} edges={['bottom']}>
      <Stack.Screen options={{ title: 'NOVÝ ZÁZNAM' }} />
      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <ScrollView contentContainerStyle={styles.scroll} keyboardShouldPersistTaps="handled">
          {place && (
            <View style={styles.contextCard}>
              <Ionicons name="location" size={20} color={colors.textMuted} />
              <Text style={styles.contextText}>{place.name}</Text>
            </View>
          )}

          {/* EČV */}
          <Text style={styles.label}>EČV</Text>
          <TextInput
            style={[styles.input, styles.ecvInput]}
            value={ecv}
            onChangeText={(t) => setEcv(t.toUpperCase())}
            placeholder="BA123AB"
            placeholderTextColor={colors.textMuted}
            autoCapitalize="characters"
            autoCorrect={false}
            testID="ecv-input"
          />

          {/* Typ MDP */}
          <Text style={styles.label}>Typ MDP</Text>
          <View style={styles.grid2}>
            {VEHICLE_TYPES.map((v) => {
              const active = vehicleType === v.key;
              return (
                <TouchableOpacity
                  key={v.key}
                  style={[styles.gridBtn, active && styles.gridBtnActive]}
                  onPress={() => setVehicleType(v.key)}
                  testID={`vtype-${v.key}`}
                >
                  <Text style={[styles.gridBtnText, active && styles.gridBtnTextActive]}>
                    {v.label}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </View>

          {/* Vodič */}
          <Text style={styles.label}>Vodič — meno a priezvisko</Text>
          <View style={styles.row2}>
            <TextInput
              style={[styles.input, { flex: 1 }]}
              value={firstName}
              onChangeText={setFirstName}
              placeholder="Meno"
              placeholderTextColor={colors.textMuted}
              testID="driver-first-input"
            />
            <TextInput
              style={[styles.input, { flex: 1 }]}
              value={lastName}
              onChangeText={setLastName}
              placeholder="Priezvisko"
              placeholderTextColor={colors.textMuted}
              testID="driver-last-input"
            />
          </View>

          {/* Časy */}
          <Text style={styles.label}>Čas kontroly</Text>
          <View style={styles.row2}>
            <View style={{ flex: 1 }}>
              <Text style={styles.subLabel}>Začiatok</Text>
              <TextInput
                style={styles.input}
                value={startTime}
                onChangeText={setStartTime}
                placeholder="HH:MM"
                placeholderTextColor={colors.textMuted}
                keyboardType="numbers-and-punctuation"
                testID="start-time-input"
              />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={styles.subLabel}>Koniec</Text>
              <View style={styles.timeRow}>
                <TextInput
                  style={[styles.input, { flex: 1 }]}
                  value={endTime}
                  onChangeText={setEndTime}
                  placeholder="HH:MM"
                  placeholderTextColor={colors.textMuted}
                  keyboardType="numbers-and-punctuation"
                  testID="end-time-input"
                />
                <TouchableOpacity
                  style={styles.nowBtn}
                  onPress={() => setEndTime(nowHHMM())}
                  testID="end-time-now"
                >
                  <Text style={styles.nowBtnText}>Teraz</Text>
                </TouchableOpacity>
              </View>
            </View>
          </View>

          {/* Rozsah */}
          <Text style={styles.label}>Rozsah vykonanej kontroly</Text>
          <View style={styles.scopeList}>
            {SCOPE_OPTIONS.map((opt) => {
              const active = scopeItems.includes(opt.label);
              return (
                <TouchableOpacity
                  key={opt.key}
                  style={[styles.scopeRow, active && styles.scopeRowActive]}
                  onPress={() =>
                    setScopeItems((prev) =>
                      prev.includes(opt.label)
                        ? prev.filter((l) => l !== opt.label)
                        : [...prev, opt.label],
                    )
                  }
                  testID={`scope-${opt.key}`}
                  activeOpacity={0.8}
                >
                  <View style={[styles.checkbox, active && styles.checkboxActive]}>
                    {active && <Ionicons name="checkmark" size={20} color="#fff" />}
                  </View>
                  <Text style={[styles.scopeText, active && styles.scopeTextActive]}>
                    {opt.label}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </View>

          {/* Výsledok */}
          <Text style={styles.label}>Výsledok kontroly</Text>
          <View style={styles.grid2}>
            {RESULTS.map((r) => {
              const active = result === r.key;
              return (
                <TouchableOpacity
                  key={r.key}
                  style={[
                    styles.gridBtn,
                    { borderColor: r.color },
                    active && { backgroundColor: r.color },
                  ]}
                  onPress={() => setResult(r.key)}
                  testID={`result-${r.key}`}
                >
                  <Text
                    style={[
                      styles.gridBtnText,
                      { color: r.color },
                      active && { color: '#fff' },
                    ]}
                  >
                    {r.label}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </View>

          {/* Kto zastavil */}
          <Text style={styles.label}>Kto MDP zastavil</Text>
          {officers.length > 0 ? (
            <View style={styles.chipRow}>
              {officers.map((o) => {
                const active = stoppedBy === o;
                return (
                  <TouchableOpacity
                    key={o}
                    style={[styles.chip, active && styles.chipActive]}
                    onPress={() => setStoppedBy(o)}
                    testID={`stopped-${o}`}
                  >
                    <Text style={[styles.chipText, active && styles.chipTextActive]}>{o}</Text>
                  </TouchableOpacity>
                );
              })}
            </View>
          ) : (
            <TextInput
              style={styles.input}
              value={stoppedBy}
              onChangeText={setStoppedBy}
              placeholder="Meno a priezvisko"
              placeholderTextColor={colors.textMuted}
            />
          )}

          {/* Kto kontroloval — multi-select */}
          <Text style={styles.label}>Kto kontroloval (možno viacerí)</Text>
          {officers.length > 0 ? (
            <View style={styles.chipRow}>
              {officers.map((o) => {
                const active = controlledByList.includes(o);
                return (
                  <TouchableOpacity
                    key={o}
                    style={[styles.chip, active && styles.chipActive]}
                    onPress={() =>
                      setControlledByList((prev) =>
                        prev.includes(o) ? prev.filter((x) => x !== o) : [...prev, o],
                      )
                    }
                    testID={`controlled-${o}`}
                  >
                    {active && (
                      <Ionicons
                        name="checkmark"
                        size={16}
                        color="#fff"
                        style={{ marginRight: 4 }}
                      />
                    )}
                    <Text style={[styles.chipText, active && styles.chipTextActive]}>{o}</Text>
                  </TouchableOpacity>
                );
              })}
            </View>
          ) : (
            <TextInput
              style={styles.input}
              value={controlledByList.join(', ')}
              onChangeText={(t) =>
                setControlledByList(
                  t
                    .split(',')
                    .map((s) => s.trim())
                    .filter((s) => s.length > 0),
                )
              }
              placeholder="Meno a priezvisko (oddelené čiarkou)"
              placeholderTextColor={colors.textMuted}
            />
          )}

          <View style={{ height: spacing.xl }} />
        </ScrollView>

        <View style={styles.bottomBar}>
          <TouchableOpacity
            style={styles.cancelBtn}
            onPress={() => router.back()}
            testID="record-cancel"
          >
            <Text style={styles.cancelText}>Zrušiť</Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[styles.saveBtn, submitting && { opacity: 0.7 }]}
            onPress={submit}
            disabled={submitting}
            testID="record-save"
          >
            {submitting ? (
              <ActivityIndicator color="#fff" />
            ) : (
              <>
                <Ionicons name="checkmark" size={22} color="#fff" />
                <Text style={styles.saveText}>ULOŽIŤ ZÁZNAM</Text>
              </>
            )}
          </TouchableOpacity>
        </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.bg },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  scroll: { padding: spacing.md, paddingBottom: 100 },
  contextCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    backgroundColor: colors.surface,
    borderLeftWidth: 4,
    borderLeftColor: colors.primary,
    padding: spacing.sm,
    marginBottom: spacing.md,
  },
  contextText: { fontSize: 14, fontWeight: '700', color: colors.text },
  label: {
    fontSize: fontSizes.label,
    fontWeight: '800',
    color: colors.textMuted,
    letterSpacing: 2.5,
    textTransform: 'uppercase',
    marginTop: spacing.md,
    marginBottom: spacing.sm,
  },
  subLabel: {
    fontSize: 10,
    fontWeight: '800',
    color: colors.textMuted,
    letterSpacing: 2,
    textTransform: 'uppercase',
    marginBottom: 4,
  },
  input: {
    height: touchTarget,
    borderWidth: 2,
    borderColor: colors.border,
    backgroundColor: colors.surface,
    paddingHorizontal: spacing.md,
    fontSize: fontSizes.data,
    fontWeight: '700',
    color: colors.text,
  },
  ecvInput: { fontSize: 24, letterSpacing: 2, fontWeight: '900' },
  textarea: { height: 88, paddingTop: spacing.sm, textAlignVertical: 'top' },
  row2: { flexDirection: 'row', gap: spacing.sm },
  grid2: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
  gridBtn: {
    flexBasis: '48%',
    flexGrow: 1,
    height: 60,
    borderWidth: 2,
    borderColor: colors.text,
    backgroundColor: colors.surface,
    alignItems: 'center',
    justifyContent: 'center',
  },
  gridBtnActive: { backgroundColor: colors.text },
  gridBtnText: {
    fontSize: 14,
    fontWeight: '900',
    color: colors.text,
    letterSpacing: 1.2,
    textTransform: 'uppercase',
    textAlign: 'center',
    paddingHorizontal: 4,
  },
  gridBtnTextActive: { color: '#fff' },
  timeRow: { flexDirection: 'row', gap: spacing.sm },
  nowBtn: {
    paddingHorizontal: spacing.md,
    height: touchTarget,
    borderWidth: 2,
    borderColor: colors.text,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.surface,
  },
  nowBtnText: { fontWeight: '900', color: colors.text, letterSpacing: 1, fontSize: 13 },
  chipRow: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
  chip: {
    paddingHorizontal: spacing.md,
    height: 52,
    flexDirection: 'row',
    borderWidth: 2,
    borderColor: colors.text,
    backgroundColor: colors.surface,
    alignItems: 'center',
    justifyContent: 'center',
  },
  chipActive: { backgroundColor: colors.primary, borderColor: colors.primary },
  chipText: { fontWeight: '800', color: colors.text, letterSpacing: 0.5, fontSize: 14 },
  chipTextActive: { color: '#fff' },
  scopeList: { gap: spacing.sm },
  scopeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    padding: spacing.md,
    borderWidth: 2,
    borderColor: colors.border,
    backgroundColor: colors.surface,
    minHeight: touchTarget,
  },
  scopeRowActive: { borderColor: colors.primary, backgroundColor: '#EFF6FF' },
  checkbox: {
    width: 28,
    height: 28,
    borderWidth: 2,
    borderColor: colors.text,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#fff',
  },
  checkboxActive: { backgroundColor: colors.primary, borderColor: colors.primary },
  scopeText: { flex: 1, fontSize: 15, fontWeight: '700', color: colors.text },
  scopeTextActive: { color: colors.primary },
  bottomBar: {
    flexDirection: 'row',
    gap: spacing.sm,
    padding: spacing.md,
    backgroundColor: colors.surface,
    borderTopWidth: 2,
    borderTopColor: colors.text,
  },
  cancelBtn: {
    flex: 1,
    height: 56,
    borderWidth: 2,
    borderColor: colors.text,
    alignItems: 'center',
    justifyContent: 'center',
  },
  cancelText: { fontWeight: '900', color: colors.text, letterSpacing: 1.5 },
  saveBtn: {
    flex: 2,
    height: 56,
    backgroundColor: colors.primary,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.sm,
  },
  saveText: { color: '#fff', fontWeight: '900', letterSpacing: 1.5 },
});
