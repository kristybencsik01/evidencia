import { useCallback, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  ActivityIndicator,
  Alert,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useFocusEffect, useLocalSearchParams, useRouter, Stack } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { colors, spacing, fontSizes, vehicleTypeLabel, resultLabel, resultColor } from '../../src/theme';
import { api, Place } from '../../src/api';

export default function PlaceScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const [place, setPlace] = useState<Place | null>(null);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    if (!id) return;
    try {
      setLoading(true);
      const data = await api.getPlace(id);
      setPlace(data);
    } catch (e: any) {
      Alert.alert('Chyba', e?.message ?? 'Nepodarilo sa načítať miesto.');
    } finally {
      setLoading(false);
    }
  }, [id]);

  useFocusEffect(
    useCallback(() => {
      load();
    }, [load]),
  );

  async function deleteRecord(recId: string) {
    try {
      await api.deleteRecord(recId);
      await load();
    } catch (e: any) {
      Alert.alert('Chyba', e?.message ?? 'Nepodarilo sa zmazať záznam.');
    }
  }

  if (loading || !place) {
    return (
      <SafeAreaView style={styles.safe}>
        <Stack.Screen options={{ title: 'MIESTO KONTROLY' }} />
        <View style={styles.center}>
          <ActivityIndicator color={colors.text} size="large" />
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.safe} edges={['bottom']}>
      <Stack.Screen options={{ title: place.name.toUpperCase().slice(0, 28) }} />
      <ScrollView contentContainerStyle={styles.scroll}>
        <View style={styles.headerCard}>
          <Ionicons name="location" size={28} color="#fff" />
          <View style={{ flex: 1, marginLeft: spacing.sm }}>
            <Text style={styles.headerLabel}>Miesto kontroly</Text>
            <Text style={styles.headerName}>{place.name}</Text>
          </View>
        </View>

        <Text style={styles.sectionLabel}>
          Kontrolované vozidlá ({place.records.length})
        </Text>

        {place.records.length === 0 ? (
          <View style={styles.emptyCard}>
            <Ionicons name="car-outline" size={42} color={colors.textMuted} />
            <Text style={styles.emptyTitle}>Žiadne záznamy</Text>
            <Text style={styles.emptySub}>Pridaj prvé skontrolované vozidlo.</Text>
          </View>
        ) : (
          place.records.map((r, idx) => (
            <View key={r.id} style={styles.recordCard} testID={`record-${r.id}`}>
              <View style={styles.recordTop}>
                <View style={styles.idxBadge}>
                  <Text style={styles.idxText}>{idx + 1}</Text>
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={styles.ecv}>{r.ecv}</Text>
                  <Text style={styles.vehicleType}>{vehicleTypeLabel(r.vehicle_type)}</Text>
                </View>
                <View style={[styles.resultBadge, { backgroundColor: resultColor(r.result) }]}>
                  <Text style={styles.resultText}>{resultLabel(r.result)}</Text>
                </View>
              </View>

              <View style={styles.divider} />

              <View style={styles.metaRow}>
                <View style={styles.metaCol}>
                  <Text style={styles.metaLabel}>Vodič</Text>
                  <Text style={styles.metaValue}>
                    {r.driver_first_name} {r.driver_last_name}
                  </Text>
                </View>
                <View style={styles.metaCol}>
                  <Text style={styles.metaLabel}>Čas</Text>
                  <Text style={styles.metaValue}>
                    {r.start_time} – {r.end_time}
                  </Text>
                </View>
              </View>

              <View style={styles.metaRow}>
                <View style={styles.metaCol}>
                  <Text style={styles.metaLabel}>Zastavil</Text>
                  <Text style={styles.metaValue}>{r.stopped_by}</Text>
                </View>
                <View style={styles.metaCol}>
                  <Text style={styles.metaLabel}>Kontroloval</Text>
                  <Text style={styles.metaValue}>{r.controlled_by}</Text>
                </View>
              </View>

              {!!r.scope && (
                <>
                  <Text style={styles.metaLabel}>Rozsah</Text>
                  <Text style={styles.metaValue}>{r.scope}</Text>
                </>
              )}

              <TouchableOpacity
                style={styles.deleteRow}
                onPress={() =>
                  Alert.alert('Zmazať záznam?', 'Operácia je nezvratná.', [
                    { text: 'Zrušiť', style: 'cancel' },
                    {
                      text: 'Zmazať',
                      style: 'destructive',
                      onPress: () => deleteRecord(r.id),
                    },
                  ])
                }
                testID={`record-delete-${r.id}`}
              >
                <Ionicons name="trash-outline" size={18} color={colors.danger} />
                <Text style={styles.deleteText}>Zmazať záznam</Text>
              </TouchableOpacity>
            </View>
          ))
        )}
      </ScrollView>

      <TouchableOpacity
        style={styles.addBtn}
        onPress={() => router.push(`/record/new?placeId=${place.id}`)}
        testID="add-record-btn"
        activeOpacity={0.85}
      >
        <Ionicons name="add" size={26} color="#fff" />
        <Text style={styles.addText}>PRIDAŤ ZÁZNAM</Text>
      </TouchableOpacity>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.bg },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  scroll: { padding: spacing.md, paddingBottom: 120 },
  headerCard: {
    backgroundColor: colors.text,
    padding: spacing.md,
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: spacing.lg,
  },
  headerLabel: {
    color: '#94A3B8',
    fontSize: fontSizes.label,
    fontWeight: '800',
    letterSpacing: 2.5,
    textTransform: 'uppercase',
  },
  headerName: { color: '#fff', fontSize: 22, fontWeight: '900', marginTop: 2 },
  sectionLabel: {
    fontSize: fontSizes.label,
    fontWeight: '800',
    color: colors.textMuted,
    letterSpacing: 3,
    textTransform: 'uppercase',
    marginBottom: spacing.sm,
  },
  emptyCard: {
    backgroundColor: colors.surface,
    borderWidth: 2,
    borderColor: colors.border,
    borderStyle: 'dashed',
    padding: spacing.xl,
    alignItems: 'center',
  },
  emptyTitle: { fontSize: 16, fontWeight: '800', color: colors.text, marginTop: spacing.sm },
  emptySub: { color: colors.textMuted, marginTop: 4, textAlign: 'center' },
  recordCard: {
    backgroundColor: colors.surface,
    borderWidth: 2,
    borderColor: colors.text,
    padding: spacing.md,
    marginBottom: spacing.md,
  },
  recordTop: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  idxBadge: {
    width: 40,
    height: 40,
    backgroundColor: colors.text,
    alignItems: 'center',
    justifyContent: 'center',
  },
  idxText: { color: '#fff', fontSize: 18, fontWeight: '900' },
  ecv: { fontSize: 22, fontWeight: '900', color: colors.text, letterSpacing: 1 },
  vehicleType: { color: colors.textMuted, fontSize: 13, fontWeight: '700', textTransform: 'uppercase', letterSpacing: 1 },
  resultBadge: { paddingHorizontal: spacing.sm, paddingVertical: 6 },
  resultText: { color: '#fff', fontWeight: '900', fontSize: 11, letterSpacing: 1.2, textTransform: 'uppercase' },
  divider: { height: 1, backgroundColor: colors.divider, marginVertical: spacing.md },
  metaRow: { flexDirection: 'row', gap: spacing.md, marginBottom: spacing.sm },
  metaCol: { flex: 1 },
  metaLabel: {
    fontSize: 10,
    fontWeight: '800',
    color: colors.textMuted,
    letterSpacing: 2,
    textTransform: 'uppercase',
    marginBottom: 2,
  },
  metaValue: { fontSize: 15, fontWeight: '700', color: colors.text, marginBottom: spacing.xs },
  deleteRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    marginTop: spacing.md,
    paddingTop: spacing.sm,
    borderTopWidth: 1,
    borderTopColor: colors.divider,
  },
  deleteText: { color: colors.danger, fontWeight: '800', fontSize: 13, letterSpacing: 1.5, textTransform: 'uppercase' },
  addBtn: {
    position: 'absolute',
    bottom: spacing.md,
    left: spacing.md,
    right: spacing.md,
    height: 64,
    backgroundColor: colors.primary,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.sm,
  },
  addText: { color: '#fff', fontSize: 16, fontWeight: '900', letterSpacing: 2 },
});
