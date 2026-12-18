import { Ionicons } from '@expo/vector-icons';
import { useFocusEffect } from '@react-navigation/native';
import React, { useCallback, useState } from 'react';
import {
  ActivityIndicator, KeyboardAvoidingView, Platform, ScrollView,
  StyleSheet, Text, TouchableOpacity, View,
} from 'react-native';
import { formatAmount } from '../helper/util';
import { walletService } from '../services/walletService';
import { useTheme } from '../theme/ThemeContext';

export default function AccountVerification({ navigation }: { navigation: any }) {
  const { colors } = useTheme();
  const styles = makeStyles(colors);
  const [methods, setMethods] = useState<any[]>([]);
  const [currentDisplayLevel, setCurrentDisplayLevel] = useState(1);
  const [totalLevels, setTotalLevels] = useState(3);
  const [expanded, setExpanded] = useState<number | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);

  const load = async () => {
    setLoading(true);
    setLoadError(null);
    try {
      const data = await walletService.getVerificationMethods();
      setMethods(data.methods || []);
      setCurrentDisplayLevel(data.current_display_level || 1);
      setTotalLevels(data.total_levels || (data.methods?.length || 1));
      const firstUnverified = (data.methods || []).find((m: any) => !m.verified);
      setExpanded(firstUnverified?.level ?? null);
    } catch (e: any) {
      setLoadError(e?.response?.data?.message || 'Unable to load verification methods.');
    } finally {
      setLoading(false);
    }
  };

  useFocusEffect(useCallback(() => { load(); }, []));

  const goVerify = (m: any) => {
    if (m.level === 3) return navigation.navigate('VerifyBvn');
    if (m.level === 4) return navigation.navigate('VerifyNin');
  };

  return (
    // ★ Outer View — guarantees full-screen dark background regardless of KAV quirks
    <View style={styles.screen}>
      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        {/* Uniform header — matches ChangePassword */}
        <View style={styles.header}>
          <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backButton}>
            <Ionicons name="arrow-back" size={24} color={colors.textPrimary} />
          </TouchableOpacity>
          <Text style={styles.title}>Account Verification</Text>
          <View style={styles.placeholder} />
        </View>

        <ScrollView
          style={{ flex: 1, backgroundColor: colors.background }}
          contentContainerStyle={styles.body}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
        >
          {/* Level summary card */}
          <View style={[styles.summaryCard, { backgroundColor: colors.card, borderColor: colors.divider }]}>
            <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
              <View>
                <Text style={{ fontSize: 11, fontWeight: '700', color: colors.textMuted, letterSpacing: 0.6 }}>
                  CURRENT STATUS
                </Text>
                <Text style={{ fontSize: 24, fontWeight: '800', color: colors.textPrimary, marginTop: 2 }}>
                  Level {currentDisplayLevel}{' '}
                  <Text style={{ fontSize: 14, fontWeight: '500', color: colors.textSecondary }}>
                    of {totalLevels}
                  </Text>
                </Text>
              </View>
              <View style={[styles.verifiedPill, { backgroundColor: colors.primary + '20' }]}>
                <Ionicons name="checkmark-circle" size={14} color={colors.primary} />
                <Text style={{ color: colors.primary, fontSize: 11, fontWeight: '700' }}>
                  LEVEL {currentDisplayLevel}
                </Text>
              </View>
            </View>
            <View style={styles.segments}>
              {Array.from({ length: totalLevels }).map((_, i) => (
                <View
                  key={i}
                  style={[
                    styles.segment,
                    { backgroundColor: i + 1 <= currentDisplayLevel ? colors.primary : colors.divider },
                  ]}
                />
              ))}
            </View>
            <Text style={{ fontSize: 12, color: colors.textSecondary, marginTop: 10 }}>
              Complete these steps to raise your limits
            </Text>
          </View>

          {loading ? (
            <View style={styles.centerBox}>
              <ActivityIndicator size="large" color={colors.primary} />
              <Text style={{ color: colors.textMuted, marginTop: 10 }}>Loading verification steps...</Text>
            </View>
          ) : loadError ? (
            <View style={styles.centerBox}>
              <Ionicons name="alert-circle-outline" size={48} color={colors.error} />
              <Text style={{ color: colors.textPrimary, fontWeight: '700', marginTop: 10 }}>Could not load steps</Text>
              <Text style={{ color: colors.textSecondary, textAlign: 'center', marginTop: 4 }}>{loadError}</Text>
              <TouchableOpacity onPress={load} style={[styles.retryBtn, { backgroundColor: colors.primary }]}>
                <Text style={{ color: '#fff', fontWeight: '700' }}>Retry</Text>
              </TouchableOpacity>
            </View>
          ) : methods.length === 0 ? (
            <View style={styles.centerBox}>
              <Ionicons name="card-outline" size={48} color={colors.textMuted} />
              <Text style={{ color: colors.textPrimary, fontWeight: '700', marginTop: 10 }}>No verification methods available</Text>
              <Text style={{ color: colors.textSecondary, textAlign: 'center', marginTop: 4 }}>Please check back later.</Text>
            </View>
          ) : methods.map((m, idx) => {
            const isExpanded = expanded === m.level;
            const isLast = idx === methods.length - 1;
            const isNextStep = !m.verified && m.level === methods.find((x: any) => !x.verified)?.level;
            const displayLevel = m.display_level || (idx + 1);

            return (
              <View key={m.level} style={styles.timelineRow}>
                <View style={styles.timelineCol}>
                  <View
                    style={[
                      styles.node,
                      { backgroundColor: m.verified ? '#22C55E' : isNextStep ? colors.primary : colors.backgroundSecondary },
                    ]}
                  >
                    {m.verified
                      ? <Ionicons name="checkmark" size={18} color="#fff" />
                      : <Text style={{ color: isNextStep ? '#fff' : colors.textMuted, fontWeight: '700' }}>{displayLevel}</Text>}
                  </View>
                  {!isLast && <View style={[styles.line, { backgroundColor: m.verified ? '#22C55E' : colors.divider }]} />}
                </View>

                <View style={[
                  styles.card,
                  { backgroundColor: colors.card, borderColor: isNextStep ? colors.primary : colors.divider },
                  isNextStep && { borderWidth: 1.5 },
                ]}>
                  <TouchableOpacity style={styles.cardHeader} onPress={() => setExpanded(isExpanded ? null : m.level)}>
                    <View style={{ flex: 1 }}>
                      <Text style={[styles.levelLabel, { color: colors.textMuted }]}>LEVEL {displayLevel}</Text>
                      <Text style={[styles.cardTitle, { color: colors.textPrimary }]}>{m.name}</Text>
                    </View>
                    {m.verified ? (
                      <View style={styles.verifiedBadge}>
                        <Ionicons name="checkmark" size={12} color="#fff" />
                        <Text style={styles.verifiedBadgeText}>Verified</Text>
                      </View>
                    ) : isNextStep ? (
                      <View style={[styles.nextBadge, { backgroundColor: colors.primary + '20' }]}>
                        <Text style={{ color: colors.primary, fontSize: 10, fontWeight: '700' }}>NEXT STEP</Text>
                      </View>
                    ) : null}
                    <Ionicons
                      name={isExpanded ? 'chevron-up' : 'chevron-down'}
                      size={18}
                      color={colors.textMuted}
                      style={{ marginLeft: 8 }}
                    />
                  </TouchableOpacity>

                  {isExpanded && (
                    <View style={[styles.cardBody, { borderTopColor: colors.divider }]}>
                      {!m.verified && (
                        <>
                          <Text style={[styles.bigStepTitle, { color: colors.textPrimary }]}>{m.name}</Text>
                          <Text style={[styles.stepDesc, { color: colors.textSecondary }]}>{m.description}</Text>

                          {m.requirements?.map((req: string, i: number) => (
                            <View key={i} style={[styles.reqRow, { backgroundColor: colors.backgroundSecondary }]}>
                              <View style={[styles.reqIcon, { backgroundColor: colors.primary + '20' }]}>
                                <Ionicons name="card-outline" size={14} color={colors.primary} />
                              </View>
                              <Text style={{ color: colors.textPrimary, fontSize: 13, flex: 1 }}>{req}</Text>
                            </View>
                          ))}
                        </>
                      )}

                      <Text style={[styles.sectionLabel, { color: colors.textMuted }]}>
                        {m.verified ? 'YOUR LIMITS AT THIS LEVEL' : 'WHAT YOU GET AT THIS LEVEL'}
                      </Text>
                      <View style={[styles.limitsBox, { backgroundColor: colors.backgroundSecondary }]}>
                        {[
                          { key: 'single', label: 'Single' },
                          { key: 'daily', label: 'Daily' },
                          { key: 'weekly', label: 'Weekly' },
                          { key: 'monthly', label: 'Monthly' },
                        ].map(({ key, label }) => {
                          const newVal = m.limits?.[key];
                          const prevVal = m.previous_limits?.[key];
                          const mult = m.multipliers?.[key];
                          return (
                            <View key={key} style={styles.limitRow}>
                              <Text style={{ color: colors.textSecondary, fontSize: 13 }}>{label}</Text>
                              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                                {!m.verified && prevVal ? (
                                  <>
                                    <Text style={{ color: colors.textMuted, fontSize: 12, textDecorationLine: 'line-through' }}>
                                      ₦{formatAmount(prevVal.toString())}
                                    </Text>
                                    <Ionicons name="arrow-forward" size={12} color={colors.textMuted} />
                                  </>
                                ) : null}
                                <Text style={{ color: colors.textPrimary, fontWeight: '700', fontSize: 13 }}>
                                  ₦{formatAmount((newVal || 0).toString())}
                                </Text>
                                {!m.verified && mult && mult > 1 ? (
                                  <View style={styles.multBadge}>
                                    <Text style={{ color: '#16A34A', fontSize: 10, fontWeight: '700' }}>{mult}x</Text>
                                  </View>
                                ) : null}
                              </View>
                            </View>
                          );
                        })}
                      </View>

                      {!m.verified && m.verify_endpoint && (
                        <TouchableOpacity
                          style={[styles.upgradeBtn, { backgroundColor: colors.primary }]}
                          onPress={() => goVerify(m)}
                        >
                          <Ionicons name="lock-closed" size={14} color="#fff" />
                          <Text style={{ color: '#fff', fontWeight: '700', marginLeft: 6 }}>Upgrade Now</Text>
                        </TouchableOpacity>
                      )}
                    </View>
                  )}
                </View>
              </View>
            );
          })}
        </ScrollView>
      </KeyboardAvoidingView>
    </View>
  );
}

const makeStyles = (colors: any) => StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.background },
  header: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
    paddingHorizontal: 20, paddingTop: 60, paddingBottom: 20,
  },
  backButton: { padding: 4 },
  title: { fontSize: 18, fontFamily: 'Poppins-SemiBold', color: colors.textPrimary },
  placeholder: { width: 32 },
  body: { paddingHorizontal: 20, paddingBottom: 80 },
  summaryCard: { borderRadius: 16, borderWidth: 1, padding: 16, marginBottom: 18 },
  verifiedPill: {
    flexDirection: 'row', alignItems: 'center', gap: 4,
    paddingHorizontal: 10, paddingVertical: 6, borderRadius: 20,
  },
  segments: { flexDirection: 'row', gap: 6, marginTop: 14 },
  segment: { flex: 1, height: 5, borderRadius: 4 },
  centerBox: { paddingVertical: 60, alignItems: 'center', justifyContent: 'center' },
  retryBtn: { marginTop: 14, paddingHorizontal: 20, paddingVertical: 10, borderRadius: 10 },
  timelineRow: { flexDirection: 'row', gap: 10, marginBottom: 14 },
  timelineCol: { alignItems: 'center', width: 36 },
  node: { width: 32, height: 32, borderRadius: 16, justifyContent: 'center', alignItems: 'center' },
  line: { width: 2, flex: 1, marginVertical: 4 },
  card: { flex: 1, borderRadius: 16, borderWidth: 1, overflow: 'hidden' },
  cardHeader: { flexDirection: 'row', alignItems: 'center', padding: 14 },
  levelLabel: { fontSize: 10, fontWeight: '700', letterSpacing: 0.6 },
  cardTitle: { fontSize: 15, fontWeight: '700', marginTop: 2 },
  verifiedBadge: {
    flexDirection: 'row', alignItems: 'center', gap: 3,
    backgroundColor: '#16A34A',
    paddingHorizontal: 8, paddingVertical: 4, borderRadius: 12,
  },
  verifiedBadgeText: { color: '#fff', fontSize: 11, fontWeight: '700' },
  nextBadge: { paddingHorizontal: 8, paddingVertical: 4, borderRadius: 12 },
  cardBody: { padding: 14, paddingTop: 12, borderTopWidth: 1 },
  bigStepTitle: { fontSize: 20, fontWeight: '800', marginBottom: 2 },
  stepDesc: { fontSize: 13, marginBottom: 10 },
  reqRow: { flexDirection: 'row', alignItems: 'center', gap: 8, padding: 10, borderRadius: 10, marginBottom: 6 },
  reqIcon: { width: 28, height: 28, borderRadius: 8, justifyContent: 'center', alignItems: 'center' },
  sectionLabel: { fontSize: 10, fontWeight: '700', letterSpacing: 0.7, marginTop: 8, marginBottom: 8 },
  limitsBox: { borderRadius: 12, padding: 12, gap: 8 },
  limitRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  multBadge: { backgroundColor: '#DCFCE7', paddingHorizontal: 6, paddingVertical: 2, borderRadius: 8 },
  upgradeBtn: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'center',
    padding: 14, borderRadius: 12, marginTop: 14,
  },
});