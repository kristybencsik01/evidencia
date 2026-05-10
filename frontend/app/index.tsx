import { useEffect, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TextInput,
  TouchableOpacity,
  ScrollView,
  Image,
  KeyboardAvoidingView,
  Platform,
  Alert,
  ActivityIndicator,
  FlatList,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { colors, spacing, fontSizes, touchTarget } from '../src/theme';
import { api, Shift } from '../src/api';

const HERO_IMG =
  'https://images.unsplash.com/photo-1708632959830-860929c71ae4?crop=entropy&cs=srgb&fm=jpg&w=1200&q=80';

function todayIso(): string {
  const d = new Date();
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

function formatDateSk(iso: string): string {
  const [y, m, d] = iso.split('-');
  if (!y || !m || !d) return iso;
  return `${d}.${m}.${y}`;
}

export default function Index() {
  const router = useRouter();
  const [date, setDate] = useState<string>(todayIso());
  const [shiftType, setShiftType] = useState<'denna' | 'nocna'>('denna');
  const [officers, setOfficers] = useState<string[]>(['', '']);
  const [submitting, setSubmitting] = useState(false);
  const [history, setHistory] = useState<Shift[]>([]);
  const [loadingHistory, setLoadingHistory] = useState(true);

  useEffect(() => {
    refreshHistory();
  }, []);

  async function refreshHistory() {
    try {
      setLoadingHistory(true);
      const list = await api.listShifts();
      setHistory(list);
    } catch (e) {
      console.warn(e);
    } finally {
      setLoadingHistory(false);
    }
  }

  function updateOfficer(idx: number, value: string) {
    setOfficers((prev) => prev.map((o, i) => (i === idx ? value : o)));
  }

  function addOfficer() {
    if (officers.length >= 6) return;
    setOfficers((prev) => [...prev, '']);
  }

  function removeOfficer(idx: number) {
    if (officers.length <= 1) return;
    setOfficers((prev) => prev.filter((_, i) => i !== idx));
  }

  function adjustDate(deltaDays: number) {
    const d = new Date(date + 'T00:00:00');
    d.setDate(d.getDate() + deltaDays);
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    setDate(`${y}-${m}-${day}`);
  }

  async function startShift() {
    const cleanOfficers = officers.map((o) => o.trim()).filter((o) => o.length > 0);
    if (cleanOfficers.length === 0) {
      Alert.alert('Chýbajú údaje', 'Zadaj aspoň jedného príslušníka.');
      return;
    }
    try {
      setSubmitting(true);
      const shift = await api.createShift({ date, shift_type: shiftType, officers: cleanOfficers });
      router.push(`/shift/${shift.id}`);
    } catch (e: any) {
      Alert.alert('Chyba', e?.message ?? 'Nepodarilo sa začať službu.');
    } finally {
      setSubmitting(false);
    }
  }

  async function deleteShift(id: string) {
    try {
      await api.deleteShift(id);
      await refreshHistory();
    } catch (e: any) {
      Alert.alert('Chyba', e?.message ?? 'Nepodarilo sa zmazať službu.');
    }
  }

  return (
    <SafeAreaView style={styles.safe} edges={['bottom']}>
      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <ScrollView
          contentContainerStyle={styles.scroll}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          <View style={styles.hero}>
            <Image source={{ uri: HERO_IMG }} style={styles.heroImg} />
            <View style={styles.heroOverlay} />
            <View style={styles.heroContent}>
              <Text style={styles.heroKicker}>EVIDENCIA</Text>
              <Text style={styles.heroTitle}>KONTROLA MDP</Text>
              <Text style={styles.heroSub}>Motorové dopravné prostriedky</Text>
            </View>
          </View>

          <View style={styles.section}>
            <Text style={styles.sectionLabel}>Dátum služby</Text>
            <View style={styles.dateRow}>
              <TouchableOpacity
                style={styles.dateNav}
                onPress={() => adjustDate(-1)}
                testID="date-prev"
              >
                <Ionicons name="chevron-back" size={28} color={colors.text} />
              </TouchableOpacity>
              <View style={styles.dateBox} testID="date-display">
                <Text style={styles.dateText}>{formatDateSk(date)}</Text>
              </View>
              <TouchableOpacity
                style={styles.dateNav}
                onPress={() => adjustDate(1)}
                testID="date-next"
              >
                <Ionicons name="chevron-forward" size={28} color={colors.text} />
              </TouchableOpacity>
            </View>
            <TouchableOpacity onPress={() => setDate(todayIso())} testID="date-today">
              <Text style={styles.todayLink}>Nastaviť na dnes</Text>
            </TouchableOpacity>
          </View>

          <View style={styles.section}>
            <Text style={styles.sectionLabel}>Zmena</Text>
            <View style={styles.toggleRow}>
              <TouchableOpacity
                style={[styles.toggle, shiftType === 'denna' && styles.toggleActive]}
                onPress={() => setShiftType('denna')}
                testID="shift-denna"
              >
                <Ionicons
                  name="sunny"
                  size={28}
                  color={shiftType === 'denna' ? '#fff' : colors.text}
                />
                <Text style={[styles.toggleText, shiftType === 'denna' && styles.toggleTextActive]}>
                  Denná
                </Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.toggle, shiftType === 'nocna' && styles.toggleActive]}
                onPress={() => setShiftType('nocna')}
                testID="shift-nocna"
              >
                <Ionicons
                  name="moon"
                  size={26}
                  color={shiftType === 'nocna' ? '#fff' : colors.text}
                />
                <Text style={[styles.toggleText, shiftType === 'nocna' && styles.toggleTextActive]}>
                  Nočná
                </Text>
              </TouchableOpacity>
            </View>
          </View>

          <View style={styles.section}>
            <View style={styles.officerHeader}>
              <Text style={styles.sectionLabel}>Príslušníci</Text>
              <TouchableOpacity
                style={styles.smallBtn}
                onPress={addOfficer}
                testID="officer-add"
              >
                <Ionicons name="add" size={20} color="#fff" />
                <Text style={styles.smallBtnText}>Pridať</Text>
              </TouchableOpacity>
            </View>
            {officers.map((o, idx) => (
              <View key={idx} style={styles.officerRow}>
                <TextInput
                  style={styles.input}
                  placeholder={`Príslušník ${idx + 1} — meno a priezvisko`}
                  placeholderTextColor={colors.textMuted}
                  value={o}
                  onChangeText={(t) => updateOfficer(idx, t)}
                  testID={`officer-input-${idx}`}
                />
                {officers.length > 1 && (
                  <TouchableOpacity
                    style={styles.removeBtn}
                    onPress={() => removeOfficer(idx)}
                    testID={`officer-remove-${idx}`}
                  >
                    <Ionicons name="close" size={22} color={colors.danger} />
                  </TouchableOpacity>
                )}
              </View>
            ))}
          </View>

          <TouchableOpacity
            style={[styles.cta, submitting && { opacity: 0.7 }]}
            onPress={startShift}
            disabled={submitting}
            testID="start-shift-btn"
            activeOpacity={0.85}
          >
            {submitting ? (
              <ActivityIndicator color="#fff" />
            ) : (
              <>
                <Text style={styles.ctaText}>ZAČAŤ SLUŽBU</Text>
                <Ionicons name="arrow-forward" size={24} color="#fff" />
              </>
            )}
          </TouchableOpacity>

          <View style={styles.historySection}>
            <Text style={styles.sectionLabel}>Predchádzajúce služby</Text>
            {loadingHistory ? (
              <ActivityIndicator color={colors.text} style={{ marginTop: spacing.md }} />
            ) : history.length === 0 ? (
              <Text style={styles.emptyText}>Zatiaľ žiadne uložené služby.</Text>
            ) : (
              <FlatList
                data={history}
                keyExtractor={(item) => item.id}
                scrollEnabled={false}
                ItemSeparatorComponent={() => <View style={{ height: spacing.sm }} />}
                renderItem={({ item }) => (
                  <TouchableOpacity
                    style={styles.historyCard}
                    onPress={() => router.push(`/shift/${item.id}`)}
                    testID={`history-item-${item.id}`}
                  >
                    <View style={{ flex: 1 }}>
                      <Text style={styles.historyDate}>{formatDateSk(item.date)}</Text>
                      <Text style={styles.historyMeta}>
                        {item.shift_type === 'denna' ? 'Denná zmena' : 'Nočná zmena'} ·{' '}
                        {item.officers.join(', ')}
                      </Text>
                    </View>
                    <TouchableOpacity
                      onPress={() =>
                        Alert.alert('Zmazať službu?', 'Operácia je nezvratná.', [
                          { text: 'Zrušiť', style: 'cancel' },
                          {
                            text: 'Zmazať',
                            style: 'destructive',
                            onPress: () => deleteShift(item.id),
                          },
                        ])
                      }
                      style={styles.iconBtn}
                      testID={`history-delete-${item.id}`}
                    >
                      <Ionicons name="trash-outline" size={20} color={colors.danger} />
                    </TouchableOpacity>
                    <Ionicons name="chevron-forward" size={22} color={colors.textMuted} />
                  </TouchableOpacity>
                )}
              />
            )}
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.bg },
  scroll: { paddingBottom: spacing.xxl },
  hero: { height: 220, position: 'relative', marginBottom: spacing.lg },
  heroImg: { width: '100%', height: '100%', resizeMode: 'cover' },
  heroOverlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(15,23,42,0.72)',
  },
  heroContent: {
    ...StyleSheet.absoluteFillObject,
    padding: spacing.lg,
    justifyContent: 'flex-end',
  },
  heroKicker: {
    color: '#94A3B8',
    fontSize: fontSizes.label,
    fontWeight: '800',
    letterSpacing: 4,
    marginBottom: spacing.xs,
  },
  heroTitle: {
    color: '#FFFFFF',
    fontSize: fontSizes.hero,
    fontWeight: '900',
    letterSpacing: -1,
    lineHeight: 44,
  },
  heroSub: {
    color: '#CBD5E1',
    fontSize: fontSizes.body,
    marginTop: spacing.xs,
    fontWeight: '600',
  },
  section: { paddingHorizontal: spacing.md, marginBottom: spacing.lg },
  sectionLabel: {
    fontSize: fontSizes.label,
    fontWeight: '800',
    color: colors.textMuted,
    letterSpacing: 3,
    textTransform: 'uppercase',
    marginBottom: spacing.sm,
  },
  dateRow: {
    flexDirection: 'row',
    alignItems: 'stretch',
    gap: spacing.sm,
  },
  dateNav: {
    width: 56,
    height: touchTarget,
    borderWidth: 2,
    borderColor: colors.text,
    backgroundColor: colors.surface,
    alignItems: 'center',
    justifyContent: 'center',
  },
  dateBox: {
    flex: 1,
    height: touchTarget,
    borderWidth: 2,
    borderColor: colors.text,
    backgroundColor: colors.surface,
    alignItems: 'center',
    justifyContent: 'center',
  },
  dateText: { fontSize: 22, fontWeight: '900', color: colors.text, letterSpacing: 1 },
  todayLink: {
    marginTop: spacing.sm,
    color: colors.primary,
    fontWeight: '700',
    fontSize: 13,
    textTransform: 'uppercase',
    letterSpacing: 1.5,
  },
  toggleRow: { flexDirection: 'row', gap: spacing.sm },
  toggle: {
    flex: 1,
    height: 72,
    borderWidth: 2,
    borderColor: colors.text,
    backgroundColor: colors.surface,
    alignItems: 'center',
    justifyContent: 'center',
    flexDirection: 'row',
    gap: spacing.sm,
  },
  toggleActive: {
    backgroundColor: colors.text,
  },
  toggleText: { fontSize: 18, fontWeight: '800', color: colors.text, letterSpacing: 1 },
  toggleTextActive: { color: '#fff' },
  officerHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: spacing.sm,
  },
  smallBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: colors.primary,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
  },
  smallBtnText: { color: '#fff', fontWeight: '800', letterSpacing: 1.5, fontSize: 13 },
  officerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    marginBottom: spacing.sm,
  },
  input: {
    flex: 1,
    height: touchTarget,
    borderWidth: 2,
    borderColor: colors.border,
    backgroundColor: colors.surface,
    paddingHorizontal: spacing.md,
    fontSize: fontSizes.data,
    fontWeight: '700',
    color: colors.text,
  },
  removeBtn: {
    width: touchTarget,
    height: touchTarget,
    borderWidth: 2,
    borderColor: colors.danger,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#fff',
  },
  cta: {
    marginHorizontal: spacing.md,
    height: 64,
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
    flexDirection: 'row',
    gap: spacing.sm,
    marginBottom: spacing.lg,
  },
  ctaText: { color: '#fff', fontSize: 18, fontWeight: '900', letterSpacing: 2 },
  historySection: { paddingHorizontal: spacing.md, marginTop: spacing.md },
  emptyText: { color: colors.textMuted, fontStyle: 'italic', marginTop: spacing.sm },
  historyCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    backgroundColor: colors.surface,
    borderWidth: 2,
    borderColor: colors.border,
    padding: spacing.md,
  },
  historyDate: { fontSize: fontSizes.data, fontWeight: '800', color: colors.text },
  historyMeta: { color: colors.textMuted, marginTop: 2, fontSize: 13 },
  iconBtn: { padding: spacing.sm },
});
