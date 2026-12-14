import { Ionicons } from '@expo/vector-icons';
import { useFocusEffect } from '@react-navigation/native';
import React, { useCallback, useState } from 'react';
import {
    ActivityIndicator, KeyboardAvoidingView, Modal, Platform,
    ScrollView, StyleSheet, Text, TextInput, TouchableOpacity, View,
} from 'react-native';
import { formatAmount } from '../helper/util';
import { walletService } from '../services/walletService';
import { useTheme } from '../theme/ThemeContext';
import { showError, showSuccess } from '../utils/toast';

export default function AccountVerification({ navigation }: { navigation: any }) {
  const { colors } = useTheme();
  const styles = makeStyles(colors);
  const [methods, setMethods] = useState<any[]>([]);
  const [expanded, setExpanded] = useState<number | null>(null);
  const [showForm, setShowForm] = useState<any>(null);
  const [formData, setFormData] = useState<Record<string, string>>({});
  const [submitting, setSubmitting] = useState(false);
  const [loading, setLoading] = useState(true);

  const load = async () => {
    setLoading(true);
    try {
      const data = await walletService.getVerificationMethods();
      setMethods(data.methods);
      const firstUnverified = data.methods.find((m: any) => !m.verified);
      setExpanded(firstUnverified?.level ?? null);
    } catch (e) { console.error(e); }
    finally { setLoading(false); }
  };

  useFocusEffect(useCallback(() => { load(); }, []));

  const openForm = (m: any) => { setShowForm(m); setFormData({}); };

  const submitForm = async () => {
    if (!showForm) return;
    setSubmitting(true);
    try {
      if (showForm.verify_endpoint.includes('bvn')) {
        await walletService.verifyBvn({
          bvn: formData.bvn, name: formData.name,
          dateOfBirth: formData.dateOfBirth, mobileNo: formData.mobileNo,
        });
      } else if (showForm.verify_endpoint.includes('nin')) {
        await walletService.verifyNin(formData.nin);
      }
      showSuccess('Success', 'Verification successful!');
      setShowForm(null);
      load();
    } catch (err: any) {
      showError('Verification failed', err?.response?.data?.message || 'Please check your details and try again.');
    } finally { setSubmitting(false); }
  };

  return (
    <View style={styles.screen}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backBtn}>
          <Ionicons name="arrow-back" size={22} color={colors.textPrimary} />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Account Verification</Text>
        <View style={{ width: 22 }} />
      </View>

      <ScrollView contentContainerStyle={styles.body}>
        <Text style={styles.subtitle}>Upgrade your account to unlock higher limits and permanent accounts.</Text>

        {loading ? (
          <ActivityIndicator color={colors.primary} size="large" style={{ marginTop: 40 }} />
        ) : methods.map((m, idx) => {
          const isExpanded = expanded === m.level;
          const isLast = idx === methods.length - 1;
          return (
            <View key={m.level} style={styles.timeline}>
              <View style={styles.row}>
                <View style={[styles.badge, { backgroundColor: m.verified ? colors.success + '20' : colors.backgroundSecondary }]}>
                  {m.verified
                    ? <Ionicons name="checkmark-circle" size={32} color={colors.success} />
                    : <Text style={[styles.badgeNum, { color: colors.textMuted }]}>{m.level}</Text>}
                </View>
                {!isLast && <View style={[styles.line, { backgroundColor: m.verified ? colors.success : colors.divider }]} />}
              </View>

              <View style={[styles.card, { backgroundColor: colors.card }]}>
                <TouchableOpacity onPress={() => setExpanded(isExpanded ? null : m.level)} style={styles.cardHeader}>
                  <View style={{ flex: 1 }}>
                    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                      <Text style={[styles.cardTitle, { color: colors.textPrimary }]}>{m.name}</Text>
                      {m.verified && (
                        <View style={[styles.verifiedBadge, { backgroundColor: colors.success + '20' }]}>
                          <Text style={{ color: colors.success, fontSize: 10, fontWeight: '700' }}>VERIFIED</Text>
                        </View>
                      )}
                    </View>
                    <Text style={[styles.cardDesc, { color: colors.textSecondary }]}>{m.description}</Text>
                  </View>
                  <Ionicons name={isExpanded ? 'chevron-up' : 'chevron-down'} size={20} color={colors.textMuted} />
                </TouchableOpacity>

                {isExpanded && (
                  <View style={styles.cardBody}>
                    <Text style={[styles.sectionLabel, { color: colors.textMuted }]}>LIMITS</Text>
                    <View style={styles.limitsGrid}>
                      {[
                        { label: 'Single',  value: m.limits.single },
                        { label: 'Daily',   value: m.limits.daily },
                        { label: 'Weekly',  value: m.limits.weekly },
                        { label: 'Monthly', value: m.limits.monthly },
                      ].map(l => (
                        <View key={l.label} style={[styles.limitBox, { backgroundColor: colors.backgroundSecondary }]}>
                          <Text style={{ fontSize: 10, color: colors.textMuted }}>{l.label}</Text>
                          <Text style={{ fontSize: 12, fontWeight: '700', color: colors.textPrimary }}>
                            ₦{formatAmount(l.value.toString())}
                          </Text>
                        </View>
                      ))}
                    </View>

                    {m.benefits?.length > 0 && (
                      <>
                        <Text style={[styles.sectionLabel, { color: colors.textMuted, marginTop: 12 }]}>BENEFITS</Text>
                        {m.benefits.map((b: string, i: number) => (
                          <View key={i} style={styles.benefitRow}>
                            <Ionicons name="checkmark-circle" size={16} color={colors.success} />
                            <Text style={{ fontSize: 13, color: colors.textPrimary, flex: 1 }}>{b}</Text>
                          </View>
                        ))}
                      </>
                    )}

                    {!m.verified && m.verify_endpoint && (
                      <TouchableOpacity
                        style={[styles.upgradeBtn, { backgroundColor: colors.primary }]}
                        onPress={() => openForm(m)}
                      >
                        <Ionicons name="lock-closed" size={14} color="#fff" />
                        <Text style={{ color: '#fff', fontWeight: '600' }}>Upgrade Now</Text>
                      </TouchableOpacity>
                    )}
                  </View>
                )}
              </View>
            </View>
          );
        })}
      </ScrollView>

      <Modal visible={!!showForm} transparent animationType="slide" onRequestClose={() => !submitting && setShowForm(null)}>
        <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : 'height'} style={{ flex: 1 }}>
          <TouchableOpacity activeOpacity={1} onPress={() => !submitting && setShowForm(null)} style={styles.overlay}>
            <View style={[styles.modalSheet, { backgroundColor: colors.card }]}>
              <Text style={[styles.modalTitle, { color: colors.textPrimary }]}>{showForm?.name}</Text>
              <Text style={{ fontSize: 13, color: colors.textSecondary, marginBottom: 16 }}>
                {showForm?.description}
              </Text>

              <ScrollView>
                {showForm?.form_fields?.map((f: any) => (
                  <View key={f.name} style={{ marginBottom: 12 }}>
                    <Text style={[styles.inputLabel, { color: colors.textSecondary }]}>{f.label}</Text>
                    <TextInput
                      style={[styles.input, { backgroundColor: colors.backgroundSecondary, color: colors.textPrimary }]}
                      placeholder={f.placeholder}
                      placeholderTextColor={colors.textMuted}
                      maxLength={f.maxlength}
                      value={formData[f.name] || ''}
                      onChangeText={t => setFormData({ ...formData, [f.name]: t })}
                      keyboardType={f.type === 'tel' ? 'phone-pad' : 'default'}
                    />
                  </View>
                ))}
              </ScrollView>

              <View style={{ flexDirection: 'row', gap: 10, marginTop: 20 }}>
                <TouchableOpacity
                  onPress={() => setShowForm(null)} disabled={submitting}
                  style={[styles.secondaryBtn, { borderColor: colors.divider }]}
                >
                  <Text style={{ color: colors.textSecondary, fontWeight: '600' }}>Cancel</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  onPress={submitForm} disabled={submitting}
                  style={[styles.primaryBtn, { backgroundColor: colors.primary }]}
                >
                  {submitting ? <ActivityIndicator color="#fff" /> : <Text style={{ color: '#fff', fontWeight: '600' }}>Verify</Text>}
                </TouchableOpacity>
              </View>
            </View>
          </TouchableOpacity>
        </KeyboardAvoidingView>
      </Modal>
    </View>
  );
}

const makeStyles = (colors: any) => StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.background },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', padding: 20, paddingTop: 60 },
  backBtn: { padding: 4 },
  headerTitle: { fontSize: 18, fontFamily: 'Poppins-SemiBold', color: colors.textPrimary },
  body: { paddingHorizontal: 20, paddingBottom: 40 },
  subtitle: { fontSize: 14, color: colors.textSecondary, marginBottom: 20 },
  timeline: { marginBottom: 16, flexDirection: 'row', gap: 12 },
  row: { alignItems: 'center', width: 48 },
  badge: { width: 48, height: 48, borderRadius: 24, justifyContent: 'center', alignItems: 'center' },
  badgeNum: { fontSize: 18, fontWeight: '700' },
  line: { width: 2, flex: 1, marginTop: 4, marginBottom: -20 },
  card: { flex: 1, borderRadius: 16, overflow: 'hidden', padding: 0 },
  cardHeader: { flexDirection: 'row', alignItems: 'center', padding: 16, gap: 10 },
  cardTitle: { fontSize: 15, fontWeight: '700' },
  cardDesc: { fontSize: 12, marginTop: 2 },
  verifiedBadge: { paddingHorizontal: 6, paddingVertical: 2, borderRadius: 6 },
  cardBody: { padding: 16, paddingTop: 0, borderTopWidth: 1, borderTopColor: colors.divider },
  sectionLabel: { fontSize: 10, fontWeight: '700', letterSpacing: 0.8, marginTop: 12, marginBottom: 6 },
  limitsGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  limitBox: { width: '48%', padding: 8, borderRadius: 8 },
  benefitRow: { flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: 6 },
  upgradeBtn: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, padding: 14, borderRadius: 10, marginTop: 14 },
  overlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.5)', justifyContent: 'flex-end' },
  modalSheet: { borderTopLeftRadius: 24, borderTopRightRadius: 24, padding: 24, maxHeight: '90%' },
  modalTitle: { fontSize: 20, fontWeight: '700', marginBottom: 6 },
  inputLabel: { fontSize: 13, marginBottom: 4 },
  input: { borderRadius: 10, padding: 14, fontSize: 15 },
  primaryBtn: { flex: 1, padding: 14, borderRadius: 10, alignItems: 'center' },
  secondaryBtn: { flex: 1, padding: 14, borderRadius: 10, alignItems: 'center', borderWidth: 1 },
});