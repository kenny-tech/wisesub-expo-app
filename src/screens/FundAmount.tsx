import { Ionicons } from '@expo/vector-icons';
import { useFocusEffect } from '@react-navigation/native';
import * as Clipboard from 'expo-clipboard';
import React, { useCallback, useState } from 'react';
import {
  ActivityIndicator, KeyboardAvoidingView, Platform, ScrollView,
  Share, StyleSheet, Text, TextInput, TouchableOpacity, View,
} from 'react-native';
import { formatAmount } from '../helper/util';
import { walletService } from '../services/walletService';
import { useTheme } from '../theme/ThemeContext';
import { showError } from '../utils/toast';

// No red — high-contrast deep backgrounds with white text
const CARD_COLORS = [
  { bg: '#6D28D9', accent: '#C4B5FD' }, // deep violet
  { bg: '#1D4ED8', accent: '#93C5FD' }, // deep blue
  { bg: '#047857', accent: '#6EE7B7' }, // deep emerald
  { bg: '#B45309', accent: '#FCD34D' }, // deep amber
  { bg: '#0F766E', accent: '#5EEAD4' }, // deep teal
];

export default function FundAmount({ navigation }: { navigation: any }) {
  const { colors } = useTheme();
  const styles = makeStyles(colors);

  const [staticAccounts, setStaticAccounts] = useState<any[]>([]);
  const [canAddMore, setCanAddMore] = useState(false);
  const [bvnVerified, setBvnVerified] = useState(false);
  const [loadingStatic, setLoadingStatic] = useState(true);
  const [generating, setGenerating] = useState(false);
  const [copied, setCopied] = useState<string | null>(null);

  const [showOneTime, setShowOneTime] = useState(false);
  const [amount, setAmount] = useState('');
  const [loadingDynamic, setLoadingDynamic] = useState(false);
  const [dynamicAccounts, setDynamicAccounts] = useState<any[]>([]);
  const [limitIssue, setLimitIssue] = useState<any | null>(null);
  const [remaining, setRemaining] = useState<any>(null);

  const loadStatic = async () => {
    setLoadingStatic(true);
    try {
      const res = await walletService.getStaticAccounts();
      setStaticAccounts(res.accounts || []);
      setCanAddMore(!!res.can_add_more);
      setBvnVerified(!!res.bvn_verified);
    } catch (e) { console.error(e); }
    finally { setLoadingStatic(false); }
  };

  useFocusEffect(useCallback(() => { loadStatic(); }, []));

  const addAnother = async () => {
    setGenerating(true);
    try {
      await walletService.generateStaticAccounts(false);
      await loadStatic();
    } catch (e: any) {
      if (e?.response?.status === 403 && e?.response?.data?.data?.requires_bvn) {
        showError('BVN Required', 'CBN requires BVN verification for permanent virtual accounts.');
        navigation.navigate('VerifyBvn');
      } else {
        showError('Error', e?.response?.data?.message || 'Could not add another bank account.');
      }
    } finally { setGenerating(false); }
  };

  const submitOneTime = async () => {
    setLimitIssue(null);
    setDynamicAccounts([]);
    setRemaining(null);
    const num = Number(amount);
    if (!num || num < 100) return showError('Error', 'Minimum funding amount is ₦100.');

    setLoadingDynamic(true);
    try {
      const check = await walletService.checkFundingAmount(num);
      if (!check.allowed) {
        setLimitIssue(check);
        setLoadingDynamic(false);
        return;
      }
    } catch (e: any) {
      showError('Error', e?.response?.data?.message || 'Could not verify funding limit.');
      setLoadingDynamic(false);
      return;
    }

    try {
      const result = await walletService.generateDynamicAccounts(num);
      setDynamicAccounts(result.accounts || []);
      setRemaining(result.remaining || null);
    } catch (e: any) {
      if (e?.response?.status === 422) {
        setLimitIssue({
          allowed: false,
          reason: e?.response?.data?.message || 'Limit exceeded.',
          max_allowed_now: e?.response?.data?.data?.max_allowed_now ?? 0,
          usage: e?.response?.data?.data?.usage ?? {},
        });
      } else {
        showError('Error', e?.response?.data?.message || 'Could not create one-time accounts.');
      }
    } finally { setLoadingDynamic(false); }
  };

  const copy = async (val: string) => {
    await Clipboard.setStringAsync(val);
    setCopied(val);
    setTimeout(() => setCopied(null), 2000);
  };

  return (
    <KeyboardAvoidingView style={styles.screen} behavior={Platform.OS === 'ios' ? 'padding' : 'height'}>
      {/* Top bar */}
      <View style={styles.topBar}>
        <TouchableOpacity onPress={() => navigation.goBack()} style={styles.topIcon}>
          <Ionicons name="arrow-back" size={22} color="#fff" />
        </TouchableOpacity>
        <TouchableOpacity onPress={() => navigation.navigate('Tabs')} style={styles.topIcon}>
          <Ionicons name="home-outline" size={22} color="#fff" />
        </TouchableOpacity>
      </View>

      <View style={styles.titleArea}>
        <Text style={[styles.title, { color: colors.textPrimary }]}>Deposit</Text>
        <Text style={[styles.subtitle, { color: colors.textSecondary }]}>Add money to your Bill Payment balance.</Text>
      </View>

      <ScrollView
        contentContainerStyle={{ padding: 16, paddingBottom: 100 }}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        {/* Your accounts */}
        <View style={styles.sectionHeader}>
          <Text style={[styles.sectionTitle, { color: colors.textPrimary }]}>Your accounts</Text>
          {staticAccounts.length > 0 && (
            <Text style={{ fontSize: 12, color: colors.textMuted }}>
              {staticAccounts.length} • swipe for more
            </Text>
          )}
        </View>

        {loadingStatic ? (
          <ActivityIndicator color={colors.primary} style={{ marginVertical: 30 }} />
        ) : staticAccounts.length === 0 ? (
          <View style={[styles.cbnCard, { backgroundColor: colors.card, borderColor: colors.divider }]}>
            <View style={styles.cbnRow}>
              <View style={[styles.cbnIconBox, { backgroundColor: colors.primary + '20' }]}>
                <Ionicons name="business-outline" size={20} color={colors.primary} />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={{ fontSize: 15, fontWeight: '700', color: colors.textPrimary }}>
                  Permanent virtual account requires BVN
                </Text>
                <Text style={{ fontSize: 13, color: colors.textSecondary, marginTop: 4, lineHeight: 18 }}>
                  CBN has mandated that to have a permanent virtual account, you need to provide your BVN.
                </Text>
                <TouchableOpacity onPress={() => navigation.navigate('VerifyBvn')}>
                  <Text style={{ color: colors.primary, fontWeight: '700', marginTop: 8 }}>
                    Verify your BVN now →
                  </Text>
                </TouchableOpacity>
                <Text style={{ fontSize: 11, color: colors.textMuted, marginTop: 6 }}>
                  You can still fund your wallet instantly with a one-time account below.
                </Text>
              </View>
            </View>
          </View>
        ) : (
          <>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 12, paddingVertical: 8 }}>
              {staticAccounts.map((a, i) => {
                const c = CARD_COLORS[i % CARD_COLORS.length];
                return (
                  <View key={i} style={[styles.bankCard, { backgroundColor: c.bg }]}>
                    <View style={styles.bankCardTop}>
                      <Text style={styles.bankName}>{a.bank_name}</Text>
                      <View style={styles.uptimePill}>
                        <Text style={styles.uptimeText}>100% uptime</Text>
                      </View>
                    </View>
                    <Text style={styles.accLabel}>ACCOUNT NUMBER</Text>
                    <Text style={styles.accNumber}>
                      {a.account_number.replace(/(\d{4})(\d{3})(\d{3})/, '$1 $2 $3')}
                    </Text>
                    <Text style={{ fontSize: 11, color: 'rgba(255,255,255,0.85)', marginTop: 2 }}>{a.account_name}</Text>

                    <View style={styles.bankMetaRow}>
                      <Text style={{ fontSize: 11, color: 'rgba(255,255,255,0.9)' }}>Usually credited in 1 min</Text>
                      <View style={styles.feePill}>
                        <Text style={styles.feePillText}>Bank charges: {a.fee_percent}%</Text>
                      </View>
                    </View>

                    <View style={styles.bankActions}>
                      <TouchableOpacity style={styles.bankActionBtn} onPress={() => copy(a.account_number)}>
                        <Ionicons name={copied === a.account_number ? 'checkmark-circle' : 'copy-outline'} size={16} color="#fff" />
                        <Text style={styles.bankActionText}>Copy number</Text>
                      </TouchableOpacity>
                      <TouchableOpacity
                        style={styles.bankActionBtn}
                        onPress={() => Share.share({ message: `${a.bank_name} - ${a.account_number}` })}
                      >
                        <Ionicons name="share-outline" size={16} color="#fff" />
                        <Text style={styles.bankActionText}>Share</Text>
                      </TouchableOpacity>
                    </View>
                  </View>
                );
              })}
            </ScrollView>

            <View style={[styles.infoBox, { backgroundColor: colors.card, borderColor: colors.divider }]}>
              <Ionicons name="flash" size={16} color={colors.primary} />
              <Text style={{ fontSize: 12, color: colors.textSecondary, flex: 1, marginLeft: 8 }}>
                Transfer from any bank app. Your balance updates by itself, no need to tell us.
              </Text>
            </View>

            {canAddMore && (
              <TouchableOpacity
                onPress={addAnother} disabled={generating}
                style={[styles.addAnotherBtn, { borderColor: colors.divider }]}
              >
                {generating ? <ActivityIndicator color={colors.primary} /> : (
                  <>
                    <Ionicons name="add" size={18} color={colors.textPrimary} />
                    <Text style={{ color: colors.textPrimary, fontWeight: '600', marginLeft: 6 }}>
                      Add another bank account
                    </Text>
                  </>
                )}
              </TouchableOpacity>
            )}
          </>
        )}

        {/* Other ways */}
        <View style={[styles.sectionHeader, { marginTop: 22 }]}>
          <Text style={[styles.sectionTitle, { color: colors.textPrimary }]}>Other ways</Text>
          <Text style={{ fontSize: 12, color: colors.textMuted }}>When you need them</Text>
        </View>

        <View style={[styles.waysCard, { backgroundColor: colors.card }]}>
          <TouchableOpacity style={styles.wayRow} onPress={() => setShowOneTime(v => !v)}>
            <View style={[styles.wayIcon, { backgroundColor: '#FEF3C7' }]}>
              <Ionicons name="time-outline" size={20} color="#D97706" />
            </View>
            <View style={{ flex: 1, marginLeft: 12 }}>
              <Text style={{ fontSize: 14, fontWeight: '700', color: colors.textPrimary }}>One-time account</Text>
              <Text style={{ fontSize: 11, color: colors.textMuted, marginTop: 2 }}>
                Instant deposit • no BVN or NIN • bank transfer for one payment • charge 1%
              </Text>
            </View>
            <Ionicons name={showOneTime ? 'chevron-up' : 'chevron-forward'} size={18} color={colors.textMuted} />
          </TouchableOpacity>

          {showOneTime && (
            <View style={{ padding: 14, borderTopWidth: 1, borderTopColor: colors.divider }}>
              <Text style={{ fontSize: 12, color: colors.textSecondary, marginBottom: 8 }}>
                Enter amount you want to fund
              </Text>
              <View style={[styles.amountInputBox, { borderColor: colors.primary }]}>
                <Text style={{ fontSize: 18, fontWeight: '700', color: colors.textPrimary }}>₦</Text>
                <TextInput
                  value={amount}
                  onChangeText={t => { setAmount(t); setLimitIssue(null); }}
                  keyboardType="numeric"
                  placeholder="0.00"
                  placeholderTextColor={colors.textMuted}
                  style={{ flex: 1, fontSize: 18, fontWeight: '700', color: colors.textPrimary, marginLeft: 6 }}
                />
              </View>

              {limitIssue && (
                <View style={styles.limitBox}>
                  <Ionicons name="warning" size={16} color="#DC2626" />
                  <View style={{ flex: 1, marginLeft: 6 }}>
                    <Text style={{ fontSize: 12, fontWeight: '700', color: '#991B1B' }}>{limitIssue.reason}</Text>
                    {limitIssue.max_allowed_now > 0 && (
                      <Text style={{ fontSize: 11, color: '#B91C1C', marginTop: 2 }}>
                        Max now: ₦{formatAmount(limitIssue.max_allowed_now.toString())}
                      </Text>
                    )}
                    <TouchableOpacity onPress={() => navigation.navigate('AccountVerification')}>
                      <Text style={{ fontSize: 11, color: colors.primary, fontWeight: '700', marginTop: 4 }}>
                        Upgrade account →
                      </Text>
                    </TouchableOpacity>
                  </View>
                </View>
              )}

              <TouchableOpacity
                onPress={submitOneTime} disabled={loadingDynamic}
                style={[styles.generateBtn, { backgroundColor: colors.primary }]}
              >
                {loadingDynamic ? <ActivityIndicator color="#fff" /> : (
                  <Text style={{ color: '#fff', fontWeight: '700' }}>Generate One-time Accounts</Text>
                )}
              </TouchableOpacity>

              {dynamicAccounts.length > 0 && (
                <View style={{ marginTop: 14, gap: 10 }}>
                  <View style={styles.warningBanner}>
                    <Text style={{ fontSize: 11, color: '#92400E' }}>
                      ⚠️ Transfer exact ₦{formatAmount(Number(amount).toString())} to ONE account below. Single-use • expires in 30 mins.
                    </Text>
                  </View>
                  {dynamicAccounts.map((a, i) => (
                    <View key={i} style={[styles.dynCard, { backgroundColor: colors.backgroundSecondary }]}>
                      <View style={{ flex: 1 }}>
                        <Text style={{ fontSize: 10, color: colors.textMuted }}>{a.bank_name}</Text>
                        <Text style={{ fontFamily: 'monospace', fontSize: 17, fontWeight: '800', color: colors.textPrimary }}>
                          {a.account_number}
                        </Text>
                        <Text style={{ fontSize: 11, color: colors.textSecondary, marginTop: 2 }}>{a.account_name}</Text>
                        <View style={{ flexDirection: 'row', gap: 6, marginTop: 6 }}>
                          <View style={[styles.tag, { backgroundColor: colors.primary + '20' }]}>
                            <Text style={{ fontSize: 10, fontWeight: '700', color: colors.primary }}>
                              Amount: ₦{formatAmount((a.amount || Number(amount)).toString())}
                            </Text>
                          </View>
                          <View style={[styles.tag, { backgroundColor: '#FEF3C7' }]}>
                            <Text style={{ fontSize: 10, fontWeight: '700', color: '#B45309' }}>
                              Fee: {a.fee_percent}%
                            </Text>
                          </View>
                        </View>
                      </View>
                      <TouchableOpacity onPress={() => copy(a.account_number)} style={{ padding: 6 }}>
                        <Ionicons name={copied === a.account_number ? 'checkmark-circle' : 'copy-outline'} size={20} color={colors.primary} />
                      </TouchableOpacity>
                    </View>
                  ))}

                  {remaining && (
                    <View style={[styles.dynCard, { backgroundColor: colors.backgroundSecondary, paddingVertical: 10 }]}>
                      <View style={{ flex: 1 }}>
                        <Text style={{ fontSize: 10, fontWeight: '700', color: colors.textMuted, marginBottom: 4 }}>
                          AFTER THIS FUNDING, YOU'LL HAVE LEFT
                        </Text>
                        <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
                          {remaining.daily !== null && (
                            <View>
                              <Text style={{ fontSize: 10, color: colors.textMuted }}>Daily</Text>
                              <Text style={{ fontSize: 12, fontWeight: '700', color: colors.textPrimary }}>
                                ₦{formatAmount(remaining.daily.toString())}
                              </Text>
                            </View>
                          )}
                          {remaining.weekly !== null && (
                            <View>
                              <Text style={{ fontSize: 10, color: colors.textMuted }}>Weekly</Text>
                              <Text style={{ fontSize: 12, fontWeight: '700', color: colors.textPrimary }}>
                                ₦{formatAmount(remaining.weekly.toString())}
                              </Text>
                            </View>
                          )}
                          {remaining.monthly !== null && (
                            <View>
                              <Text style={{ fontSize: 10, color: colors.textMuted }}>Monthly</Text>
                              <Text style={{ fontSize: 12, fontWeight: '700', color: colors.textPrimary }}>
                                ₦{formatAmount(remaining.monthly.toString())}
                              </Text>
                            </View>
                          )}
                        </View>
                      </View>
                    </View>
                  )}
                </View>
              )}
            </View>
          )}
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const makeStyles = (colors: any) => StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.background },
  topBar: { flexDirection: 'row', justifyContent: 'space-between', paddingHorizontal: 16, paddingTop: 54 },
  topIcon: { width: 42, height: 42, borderRadius: 14, backgroundColor: '#1F2937', justifyContent: 'center', alignItems: 'center' },
  titleArea: { paddingHorizontal: 18, paddingVertical: 14 },
  title: { fontSize: 26, fontWeight: '800' },
  subtitle: { fontSize: 13, marginTop: 2 },
  sectionHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8, marginTop: 6 },
  sectionTitle: { fontSize: 16, fontWeight: '700' },
  cbnCard: { borderRadius: 16, padding: 16, borderWidth: 1, marginBottom: 12 },
  cbnRow: { flexDirection: 'row', gap: 12 },
  cbnIconBox: { width: 44, height: 44, borderRadius: 12, justifyContent: 'center', alignItems: 'center' },
  bankCard: { width: 300, borderRadius: 20, padding: 18, marginRight: 12, shadowColor: '#000', shadowOpacity: 0.2, shadowRadius: 8, elevation: 4 },
  bankCardTop: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  bankName: { color: '#fff', fontSize: 17, fontWeight: '800' },
  uptimePill: { backgroundColor: 'rgba(255,255,255,0.25)', paddingHorizontal: 10, paddingVertical: 4, borderRadius: 12 },
  uptimeText: { color: '#fff', fontSize: 10, fontWeight: '700' },
  accLabel: { color: 'rgba(255,255,255,0.75)', fontSize: 10, letterSpacing: 1, marginTop: 16 },
  accNumber: { color: '#fff', fontSize: 28, fontWeight: '800', letterSpacing: 1.5, marginTop: 4 },
  bankMetaRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginTop: 14 },
  feePill: { backgroundColor: 'rgba(255,255,255,0.25)', paddingHorizontal: 10, paddingVertical: 4, borderRadius: 12 },
  feePillText: { color: '#fff', fontSize: 10, fontWeight: '700' },
  bankActions: { flexDirection: 'row', gap: 8, marginTop: 14 },
  bankActionBtn: { flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', backgroundColor: 'rgba(255,255,255,0.2)', borderRadius: 12, paddingVertical: 10, gap: 6 },
  bankActionText: { color: '#fff', fontSize: 12, fontWeight: '700' },
  infoBox: { flexDirection: 'row', alignItems: 'center', borderRadius: 14, borderWidth: 1, padding: 12, marginTop: 12 },
  addAnotherBtn: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', borderRadius: 14, borderWidth: 1, paddingVertical: 14, marginTop: 12 },
  waysCard: { borderRadius: 16, overflow: 'hidden' },
  wayRow: { flexDirection: 'row', alignItems: 'center', padding: 14 },
  wayIcon: { width: 42, height: 42, borderRadius: 12, justifyContent: 'center', alignItems: 'center' },
  amountInputBox: { flexDirection: 'row', alignItems: 'center', borderWidth: 1.5, borderRadius: 12, padding: 12 },
  generateBtn: { borderRadius: 12, paddingVertical: 13, alignItems: 'center', marginTop: 10 },
  warningBanner: { backgroundColor: '#FEF3C7', borderRadius: 10, padding: 10 },
  dynCard: { flexDirection: 'row', alignItems: 'center', padding: 12, borderRadius: 12 },
  tag: { paddingHorizontal: 8, paddingVertical: 3, borderRadius: 6 },
  limitBox: { flexDirection: 'row', backgroundColor: '#FEE2E2', borderRadius: 10, padding: 10, marginTop: 10 },
});