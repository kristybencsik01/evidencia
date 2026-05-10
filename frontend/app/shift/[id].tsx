import { useCallback, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ActivityIndicator,
  ScrollView,
  TextInput,
  Modal,
  Alert,
  Platform,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useFocusEffect, useLocalSearchParams, useRouter, Stack } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import * as Print from 'expo-print';
import * as Sharing from 'expo-sharing';
import { colors, spacing, fontSizes, touchTarget } from '../../src/theme';
import { api, ShiftFull } from '../../src/api';
import { buildShiftHtml } from '../../src/pdf';

function formatDateSk(iso: string): string {
  const [y, m, d] = iso.split('-');
  if (!y || !m || !d) return iso;
  return `${d}.${m}.${y}`;
}

export default function ShiftScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const [shift, setShift] = useState<ShiftFull | null>(null);
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [placeName, setPlaceName] = useState('');
  const [adding, setAdding] = useState(false);
  const [generating, setGenerating] = useState(false);

  const load = useCallback(async () => {
    if (!id) return;
    try {
      setLoading(true);
      const data = await api.getShift(id);
      setShift(data);
    } catch (e: any) {
      Alert.alert('Chyba', e?.message ?? 'Nepodarilo sa načítať službu.');
    } finally {
      setLoading(false);
    }
  }, [id]);

  useFocusEffect(
    useCallback(() => {
      load();
    }, [load]),
  );

  async function addPlace() {
    const name = placeName.trim();
    if (!name) {
      Alert.alert('Chýba názov', 'Zadaj názov miesta kontroly.');
      return;
    }
    try {
      setAdding(true);
      await api.addPlace(id!, name);
      setPlaceName('');
      setModalOpen(false);
      await load();
    } catch (e: any) {
      Alert.alert('Chyba', e?.message ?? 'Nepodarilo sa pridať miesto.');
    } finally {
      setAdding(false);
    }
  }

  async function deletePlace(placeId: string) {
    try {
      await api.deletePlace(placeId);
      await load();
    } catch (e: any) {
      Alert.alert('Chyba', e?.message ?? 'Nepodarilo sa zmazať miesto.');
    }
  }

  async function generatePdf() {
    if (!shift) return;
    const totalRecords = shift.places.reduce((sum, p) => sum + p.records.length, 0);
    if (totalRecords === 0) {
      Alert.alert(
        'Žiadne záznamy',
        'V tejto službe ešte nie sú žiadne záznamy. Pridaj aspoň jedno auto.',
      );
      return;
    }
    try {
      setGenerating(true);
      const html = buildShiftHtml(shift);
      const { uri } = await Print.printToFileAsync({ html, base64: false });
      if (Platform.OS === 'web') {
        // On web, just open the file in a new tab.
        window.open(uri, '_blank');
      } else {
        const canShare = await Sharing.isAvailableAsync();
        if (canShare) {
          await Sharing.shareAsync(uri, {
            mimeType: 'application/pdf',
            dialogTitle: 'Zdieľať výkaz služby',
            UTI: 'com.adobe.pdf',
          });
        } else {
          Alert.alert('PDF vytvorené', `Súbor: ${uri}`);
        }
      }
    } catch (e: any) {
      Alert.alert('Chyba pri generovaní PDF', e?.message ?? 'Neznáma chyba.');
    } finally {
      setGenerating(false);
    }
  }

  if (loading || !shift) {
    return (
      <SafeAreaView style={styles.safe}>
        <Stack.Screen options={{ title: 'SLUŽBA' }} />
        <View style={styles.center}>
          <ActivityIndicator color={colors.text} size="large" />
        </View>
      </SafeAreaView>
    );
  }

  const totalRecords = shift.places.reduce((s, p) => s + p.records.length, 0);

  return (
    <SafeAreaView style={styles.safe} edges={['bottom']}>
      <Stack.Screen options={{ title: 'SLUŽBA' }} />
      <ScrollView contentContainerStyle={styles.scroll}>
        <View style={styles.summaryCard} testID="shift-summary">
          <View style={styles.summaryRow}>
            <View style={styles.summaryItem}>
              <Text style={styles.summaryLabel}>Dátum</Text>
              <Text style={styles.summaryValue}>{formatDateSk(shift.date)}</Text>
            </View>
            <View style={styles.summaryItem}>
              <Text style={styles.summaryLabel}>Zmena</Text>
              <Text style={styles.summaryValue}>
                {shift.shift_type === 'denna' ? 'Denná' : 'Nočná'}
              </Text>
            </View>
          </View>
          <View style={styles.summaryDivider} />
          <Text style={styles.summaryLabel}>Príslušníci</Text>
          <Text style={styles.summaryValue}>{shift.officers.join(', ')}</Text>
          <View style={styles.statsRow}>
            <View style={styles.statBox}>
              <Text style={styles.statNum}>{shift.places.length}</Text>
              <Text style={styles.statText}>Miesta</Text>
            </View>
            <View style={styles.statBox}>
              <Text style={styles.statNum}>{totalRecords}</Text>
              <Text style={styles.statText}>Záznamy</Text>
            </View>
          </View>
        </View>

        <View style={styles.placesHeader}>
          <Text style={styles.sectionLabel}>Miesta kontroly</Text>
          <TouchableOpacity
            style={styles.addPlaceBtn}
            onPress={() => setModalOpen(true)}
            testID="add-place-btn"
          >
            <Ionicons name="add" size={22} color="#fff" />
            <Text style={styles.addPlaceText}>Pridať miesto</Text>
          </TouchableOpacity>
        </View>

        {shift.places.length === 0 ? (
          <View style={styles.emptyCard}>
            <Ionicons name="location-outline" size={42} color={colors.textMuted} />
            <Text style={styles.emptyTitle}>Žiadne miesta kontroly</Text>
            <Text style={styles.emptySub}>
              Pridaj prvé miesto kontroly cez tlačidlo vyššie.
            </Text>
          </View>
        ) : (
          shift.places.map((p) => (
            <TouchableOpacity
              key={p.id}
              style={styles.placeCard}
              onPress={() => router.push(`/place/${p.id}`)}
              testID={`place-card-${p.id}`}
              activeOpacity={0.85}
            >
              <View style={styles.placeIcon}>
                <Ionicons name="location" size={26} color="#fff" />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={styles.placeName}>{p.name}</Text>
                <Text style={styles.placeMeta}>
                  {p.records.length} {p.records.length === 1 ? 'záznam' : 'záznamov'}
                </Text>
              </View>
              <TouchableOpacity
                onPress={() =>
                  Alert.alert('Zmazať miesto?', 'Zmažú sa aj všetky záznamy.', [
                    { text: 'Zrušiť', style: 'cancel' },
                    {
                      text: 'Zmazať',
                      style: 'destructive',
                      onPress: () => deletePlace(p.id),
                    },
                  ])
                }
                style={styles.iconBtn}
                testID={`place-delete-${p.id}`}
              >
                <Ionicons name="trash-outline" size={20} color={colors.danger} />
              </TouchableOpacity>
              <Ionicons name="chevron-forward" size={22} color={colors.textMuted} />
            </TouchableOpacity>
          ))
        )}
      </ScrollView>

      <TouchableOpacity
        style={[styles.pdfBtn, generating && { opacity: 0.7 }]}
        onPress={generatePdf}
        disabled={generating}
        testID="generate-pdf-btn"
        activeOpacity={0.85}
      >
        {generating ? (
          <ActivityIndicator color="#fff" />
        ) : (
          <>
            <Ionicons name="document-text" size={22} color="#fff" />
            <Text style={styles.pdfText}>VYGENEROVAŤ A ZDIEĽAŤ PDF</Text>
          </>
        )}
      </TouchableOpacity>

      <Modal
        animationType="slide"
        transparent
        visible={modalOpen}
        onRequestClose={() => setModalOpen(false)}
      >
        <View style={styles.modalBackdrop}>
          <View style={styles.modalCard} testID="add-place-modal">
            <Text style={styles.modalTitle}>Nové miesto kontroly</Text>
            <Text style={styles.sectionLabel}>Názov miesta</Text>
            <TextInput
              style={styles.input}
              placeholder="napr. R1 odpočívadlo Šulekovo"
              placeholderTextColor={colors.textMuted}
              value={placeName}
              onChangeText={setPlaceName}
              autoFocus
              testID="place-name-input"
            />
            <View style={styles.modalActions}>
              <TouchableOpacity
                style={styles.modalCancel}
                onPress={() => {
                  setPlaceName('');
                  setModalOpen(false);
                }}
                testID="place-cancel"
              >
                <Text style={styles.modalCancelText}>Zrušiť</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.modalConfirm, adding && { opacity: 0.7 }]}
                onPress={addPlace}
                disabled={adding}
                testID="place-confirm"
              >
                {adding ? (
                  <ActivityIndicator color="#fff" />
                ) : (
                  <Text style={styles.modalConfirmText}>Pridať</Text>
                )}
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.bg },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  scroll: { padding: spacing.md, paddingBottom: 120 },
  summaryCard: {
    backgroundColor: colors.text,
    padding: spacing.md,
    marginBottom: spacing.lg,
  },
  summaryRow: { flexDirection: 'row', gap: spacing.md },
  summaryItem: { flex: 1 },
  summaryLabel: {
    color: '#94A3B8',
    fontSize: fontSizes.label,
    fontWeight: '800',
    letterSpacing: 2.5,
    textTransform: 'uppercase',
    marginBottom: 2,
  },
  summaryValue: { color: '#fff', fontSize: 18, fontWeight: '800' },
  summaryDivider: { height: 1, backgroundColor: '#334155', marginVertical: spacing.md },
  statsRow: { flexDirection: 'row', gap: spacing.sm, marginTop: spacing.md },
  statBox: {
    flex: 1,
    backgroundColor: '#1E293B',
    padding: spacing.sm,
    alignItems: 'center',
  },
  statNum: { color: '#fff', fontSize: 28, fontWeight: '900' },
  statText: { color: '#94A3B8', fontSize: 11, letterSpacing: 2, fontWeight: '800' },
  placesHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: spacing.sm,
  },
  sectionLabel: {
    fontSize: fontSizes.label,
    fontWeight: '800',
    color: colors.textMuted,
    letterSpacing: 3,
    textTransform: 'uppercase',
  },
  addPlaceBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: colors.primary,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
  },
  addPlaceText: { color: '#fff', fontWeight: '800', letterSpacing: 1, fontSize: 13 },
  emptyCard: {
    backgroundColor: colors.surface,
    borderWidth: 2,
    borderColor: colors.border,
    borderStyle: 'dashed',
    padding: spacing.xl,
    alignItems: 'center',
    marginTop: spacing.sm,
  },
  emptyTitle: {
    fontSize: 16,
    fontWeight: '800',
    color: colors.text,
    marginTop: spacing.sm,
  },
  emptySub: { color: colors.textMuted, marginTop: 4, textAlign: 'center' },
  placeCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    backgroundColor: colors.surface,
    borderWidth: 2,
    borderColor: colors.text,
    padding: spacing.md,
    marginBottom: spacing.sm,
  },
  placeIcon: {
    width: 48,
    height: 48,
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  placeName: { fontSize: fontSizes.data, fontWeight: '800', color: colors.text },
  placeMeta: { color: colors.textMuted, marginTop: 2, fontSize: 13 },
  iconBtn: { padding: spacing.sm },
  pdfBtn: {
    position: 'absolute',
    bottom: spacing.md,
    left: spacing.md,
    right: spacing.md,
    height: 64,
    backgroundColor: colors.success,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.sm,
  },
  pdfText: { color: '#fff', fontSize: 16, fontWeight: '900', letterSpacing: 1.5 },
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(15,23,42,0.7)',
    justifyContent: 'center',
    padding: spacing.lg,
  },
  modalCard: { backgroundColor: colors.surface, padding: spacing.lg, borderWidth: 3, borderColor: colors.text },
  modalTitle: { fontSize: 22, fontWeight: '900', color: colors.text, marginBottom: spacing.md, letterSpacing: 0.5 },
  input: {
    height: touchTarget,
    borderWidth: 2,
    borderColor: colors.border,
    backgroundColor: colors.bg,
    paddingHorizontal: spacing.md,
    fontSize: fontSizes.data,
    fontWeight: '700',
    color: colors.text,
    marginBottom: spacing.lg,
  },
  modalActions: { flexDirection: 'row', gap: spacing.sm },
  modalCancel: {
    flex: 1,
    height: 56,
    borderWidth: 2,
    borderColor: colors.text,
    alignItems: 'center',
    justifyContent: 'center',
  },
  modalCancelText: { fontSize: 15, fontWeight: '900', color: colors.text, letterSpacing: 1.5 },
  modalConfirm: {
    flex: 1,
    height: 56,
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  modalConfirmText: { fontSize: 15, fontWeight: '900', color: '#fff', letterSpacing: 1.5 },
});
