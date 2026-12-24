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

const CARD_COLORS = [
  { bg: '#6D28D9', accent: '#C4B5FD' },
  { bg: '#1D4ED8', accent: '#93C5FD' },
  { bg: '#047857', accent: '#6EE7B7' },
  { bg: '#B45309', accent: '#FCD34D' },
  { bg: '#0F766E', accent: '#5EEAD4' },
];

const formatNuban = (n: string) =>
  /^\d{10}$/.test(n) ? n.replace(/(\d{4})(\d{3})(\d{3})/, '$1 $2 $3') : n;

const formatFeeLabel = (a: any): string => {
  if (a.fee_type === 'flat') {
    const v = Number(a.fee_value || 0);
    return `₦${Number.isInteger(v) ? v.toLocaleString() : v.toFixed(2)} flat`;
  }
  const pct = Number(a.fee_percent ?? a.fee_value ?? 0);
  return `${pct}%`;
};

export default function FundAmount({ navigation }: { navigation: any }) {
  const { colors } = useTheme();
  const styles = makeStyles(colors);

  const [staticAccounts, setStaticAccounts] = useState<any[]>([]);
  const [canAddMore, setCanAddMore] = useState(false);
  const [bvnVerified, setBvnVerified] = useState(false);
  const [loadingStatic, setLoadingStatic] = useState(true);
  const [generating, setGenerating] = useState(false);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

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
      const accounts = result.accounts || [];
      setDynamicAccounts(accounts);
      setRemaining(result.remaining || null);

      if (accounts.length > 0) {
        navigation.navigate('OneTimeAccounts', {
          accounts,
          amount: num,
          remaining: result.remaining || null,
        });
      }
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

  const copy = async (val: string, key: string) => {
    await Clipboard.setStringAsync(val);
    setCopiedKey(key);
    setTimeout(() => setCopiedKey(null), 2000);
  };

  return (
    <View style={styles.screen}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backButton}>
          <Ionicons name="arrow-back" size={24} color={colors.textPrimary} />
        </TouchableOpacity>
        <Text style={styles.title}>Deposit</Text>
        <View style={styles.placeholder} />
      </View>

      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        keyboardVerticalOffset={Platform.OS === 'ios' ? 90 : 0}
      >
        <ScrollView
          style={{ flex: 1, backgroundColor: colors.background }}
          contentContainerStyle={{ paddingHorizontal: 20, paddingBottom: 100 }}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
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
          ) : staticAccounts.length === 0 && !bvnVerified ? (
            /* ── State 1: no accounts, BVN not verified ── */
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
          ) : staticAccounts.length === 0 && bvnVerified ? (
            /* ── State 2: no accounts, BVN IS verified → generate first account ── */
            <View style={[styles.cbnCard, { backgroundColor: colors.card, borderColor: colors.divider }]}>
              <View style={styles.cbnRow}>
                <View style={[styles.cbnIconBox, { backgroundColor: colors.primary + '20' }]}>
                  <Ionicons name="checkmark-circle-outline" size={22} color={colors.primary} />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={{ fontSize: 15, fontWeight: '700', color: colors.textPrimary }}>
                    BVN verified — generate your first bank account
                  </Text>
                  <Text style={{ fontSize: 13, color: colors.textSecondary, marginTop: 4, lineHeight: 18 }}>
                    Your BVN is verified. Create a permanent virtual account to start receiving bank transfers instantly.
                  </Text>

                  <TouchableOpacity
                    onPress={addAnother}
                    disabled={generating}
                    style={{
                      flexDirection: 'row',
                      alignItems: 'center',
                      justifyContent: 'center',
                      backgroundColor: colors.primary,
                      borderRadius: 12,
                      paddingVertical: 13,
                      marginTop: 14,
                    }}
                  >
                    {generating ? (
                      <ActivityIndicator color="#fff" />
                    ) : (
                      <>
                        <Ionicons name="add-circle-outline" size={18} color="#fff" />
                        <Text style={{ color: '#fff', fontWeight: '700', fontSize: 14, marginLeft: 6 }}>
                          Generate Permanent Account
                        </Text>
                      </>
                    )}
                  </TouchableOpacity>

                  <Text style={{ fontSize: 11, color: colors.textMuted, marginTop: 8 }}>
                    You can also fund your wallet instantly with a one-time account below.
                  </Text>
                </View>
              </View>
            </View>
          ) : (
            /* ── State 3: has accounts ── */
            <>
              <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 12, paddingVertical: 8 }}>
                {staticAccounts.map((a, i) => {
                  const c = CARD_COLORS[i % CARD_COLORS.length];
                  const accKey = `static-${a.account_number}-${i}`;
                  return (
                    <View key={i} style={[styles.bankCard, { backgroundColor: c.bg }]}>
                      <View style={styles.bankCardTop}>
                        <Text style={styles.bankName}>{a.bank_name}</Text>
                        {/* <View style={styles.uptimePill}>
                          <Text style={styles.uptimeText}>100% uptime</Text>
                        </View> */}
                      </View>
                      <Text
                        style={styles.accLabel}
                        numberOfLines={1}
                      >
                        ACCOUNT NUMBER
                      </Text>

                      <Text
                        style={styles.accNumber}
                        numberOfLines={1}
                        adjustsFontSizeToFit
                        minimumFontScale={0.7}
                      >
                        {formatNuban(a.account_number)}
                      </Text>

                      <Text
                        style={styles.accName}
                        numberOfLines={2}
                        ellipsizeMode="tail"
                      >
                        {a.account_name}
                      </Text>

                      <View style={styles.bankMetaRow}>
                        <Text style={{ fontSize: 11, color: 'rgba(255,255,255,0.9)' }}>Usually credited in 1 min</Text>
                        <View style={styles.feePill}>
                          <Text style={styles.feePillText}>Bank charges: {formatFeeLabel(a)}</Text>
                        </View>
                      </View>

                      <View style={styles.bankActions}>
                        <TouchableOpacity style={styles.bankActionBtn} onPress={() => copy(a.account_number, accKey)}>
                          <Ionicons name={copiedKey === accKey ? 'checkmark-circle' : 'copy-outline'} size={16} color="#fff" />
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
          <View style={[styles.sectionHeader, { marginTop: 24 }]}>
            <Text style={[styles.sectionTitle, { color: colors.textPrimary }]}>Other ways</Text>
          </View>

          <View style={[styles.waysCard, { backgroundColor: colors.card, borderColor: colors.divider, borderWidth: 1 }]}>
            <TouchableOpacity style={styles.wayRow} onPress={() => setShowOneTime(v => !v)}>
              <View style={[styles.wayIcon, { backgroundColor: '#FEF3C7' }]}>
                <Ionicons name="time-outline" size={22} color="#D97706" />
              </View>
              <View style={{ flex: 1, marginLeft: 12 }}>
                <Text style={{ fontSize: 16, fontWeight: '700', color: colors.textPrimary }}>
                  One-time account
                </Text>
                <Text style={{ fontSize: 13, color: colors.textSecondary, marginTop: 4, lineHeight: 19 }}>
                  Instant deposit • no BVN or NIN • bank transfer for one payment • provider fee applies
                </Text>
              </View>
              <Ionicons name={showOneTime ? 'chevron-up' : 'chevron-forward'} size={20} color={colors.textMuted} />
            </TouchableOpacity>

            {showOneTime && (
              <View style={{ padding: 16, borderTopWidth: 1, borderTopColor: colors.divider }}>
                <Text style={{ fontSize: 14, fontWeight: '600', color: colors.textPrimary, marginBottom: 10 }}>
                  Enter amount you want to fund
                </Text>
                <View style={[styles.amountInputBox, { borderColor: colors.primary, backgroundColor: colors.backgroundSecondary }]}>
                  <Text style={{ fontSize: 20, fontWeight: '700', color: colors.textPrimary }}>₦</Text>
                  <TextInput
                    value={amount}
                    onChangeText={t => { setAmount(t); setLimitIssue(null); }}
                    keyboardType="numeric"
                    placeholder="0.00"
                    placeholderTextColor={colors.textMuted}
                    style={{ flex: 1, fontSize: 20, fontWeight: '700', color: colors.textPrimary, marginLeft: 6 }}
                  />
                </View>

                {limitIssue && (
                  <View style={styles.limitBox}>
                    <Ionicons name="warning" size={18} color="#DC2626" style={{ marginTop: 1 }} />
                    <View style={{ flex: 1, marginLeft: 8 }}>
                      <Text style={{ fontSize: 13, fontWeight: '700', color: '#991B1B' }}>{limitIssue.reason}</Text>
                      {limitIssue.max_allowed_now > 0 && (
                        <Text style={{ fontSize: 12, color: '#B91C1C', marginTop: 2 }}>
                          Max now: ₦{formatAmount(limitIssue.max_allowed_now.toString())}
                        </Text>
                      )}
                      <TouchableOpacity onPress={() => navigation.navigate('AccountVerification')}>
                        <Text style={{ fontSize: 12, color: colors.primary, fontWeight: '700', marginTop: 6 }}>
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
                    <Text style={{ color: '#fff', fontWeight: '700', fontSize: 15 }}>Generate One-time Accounts</Text>
                  )}
                </TouchableOpacity>

                <Text style={{ fontSize: 12, color: colors.textMuted, textAlign: 'center', marginTop: 8 }}>
                  We'll open a fresh screen with your account details once generated.
                </Text>

                {dynamicAccounts.length > 0 && (
                  <TouchableOpacity
                    onPress={() => navigation.navigate('OneTimeAccounts', {
                      accounts: dynamicAccounts,
                      amount: Number(amount),
                      remaining,
                    })}
                    style={[styles.viewAccountsBtn, { borderColor: colors.primary, backgroundColor: colors.primary + '10' }]}
                  >
                    <Ionicons name="card-outline" size={18} color={colors.primary} />
                    <Text style={{ color: colors.primary, fontWeight: '700', marginLeft: 8 }}>
                      View one-time accounts ({dynamicAccounts.length})
                    </Text>
                  </TouchableOpacity>
                )}
              </View>
            )}
          </View>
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
  sectionHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10, marginTop: 6 },
  sectionTitle: { fontSize: 16, fontWeight: '700' },
  cbnCard: { borderRadius: 16, padding: 16, borderWidth: 1, marginBottom: 12 },
  cbnRow: { flexDirection: 'row', gap: 12 },
  cbnIconBox: { width: 44, height: 44, borderRadius: 12, justifyContent: 'center', alignItems: 'center' },
  bankCard: { width: 300, borderRadius: 20, padding: 18, marginRight: 12, overflow: 'hidden', shadowColor: '#000', shadowOpacity: 0.2, shadowRadius: 8, elevation: 4 },
  accNumber: {
    color: '#fff',
    fontSize: 28,
    fontWeight: '800',
    letterSpacing: 1.5,
    marginTop: 4,
  },
  accName: {
    color: 'rgba(255,255,255,0.85)',
    fontSize: 11,
    marginTop: 2,
    // allow wrapping within the card
    flexShrink: 1,
  },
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
  wayRow: { flexDirection: 'row', alignItems: 'center', padding: 16 },
  wayIcon: { width: 46, height: 46, borderRadius: 12, justifyContent: 'center', alignItems: 'center' },
  amountInputBox: { flexDirection: 'row', alignItems: 'center', borderWidth: 1.5, borderRadius: 12, padding: 14 },
  generateBtn: { borderRadius: 12, paddingVertical: 14, alignItems: 'center', marginTop: 12 },
  viewAccountsBtn: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'center',
    borderRadius: 12, borderWidth: 1, paddingVertical: 13, marginTop: 12,
  },
  limitBox: { flexDirection: 'row', backgroundColor: '#FEE2E2', borderRadius: 10, padding: 12, marginTop: 10 },
});