import { Ionicons } from '@expo/vector-icons';
import { useFocusEffect } from '@react-navigation/native';
import * as Clipboard from 'expo-clipboard';
import React, { useCallback, useState } from 'react';
import {
  ActivityIndicator, ScrollView, StyleSheet, Text, TextInput,
  TouchableOpacity, View,
} from 'react-native';
import { formatAmount } from '../helper/util';
import { walletService } from '../services/walletService';
import { useTheme } from '../theme/ThemeContext';
import { showError } from '../utils/toast';

export default function FundAmount({ navigation }: { navigation: any }) {
  const { colors } = useTheme();
  const styles = makeStyles(colors);

  const [staticAccounts, setStaticAccounts] = useState<any[]>([]);
  const [dynamicAccounts, setDynamicAccounts] = useState<any[]>([]);
  const [amount, setAmount] = useState('');
  const [loadingStatic, setLoadingStatic] = useState(true);
  const [loadingDynamic, setLoadingDynamic] = useState(false);
  const [generating, setGenerating] = useState(false);
  const [copied, setCopied] = useState<string | null>(null);
  const [showDynamic, setShowDynamic] = useState(false);
  const [limitIssue, setLimitIssue] = useState<any | null>(null);
  const [remaining, setRemaining] = useState<any>(null);

  const loadStatic = async () => {
    setLoadingStatic(true);
    try {
      const accounts = await walletService.getStaticAccounts();
      setStaticAccounts(accounts);
    } catch (e) { console.error(e); }
    finally { setLoadingStatic(false); }
  };

  useFocusEffect(useCallback(() => { loadStatic(); }, []));

  const generatePermanent = async () => {
    setGenerating(true);
    try {
      const accounts = await walletService.generateStaticAccounts();
      setStaticAccounts(accounts);
    } catch (e: any) {
      showError('Error', e?.response?.data?.message || 'Could not generate account.');
    } finally { setGenerating(false); }
  };

  const submitAmount = async () => {
    setLimitIssue(null);
    setShowDynamic(false);
    setDynamicAccounts([]);
    setRemaining(null);

    const num = Number(amount);
    if (!num || num < 100) {
      showError('Error', 'Minimum funding amount is ₦100.');
      return;
    }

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
      setDynamicAccounts(result.accounts);
      setRemaining(result.remaining || null);
      setShowDynamic(true);
    } catch (e: any) {
      if (e?.response?.status === 422) {
        setLimitIssue({
          allowed: false,
          reason: e?.response?.data?.message || 'Limit exceeded.',
          max_allowed_now: e?.response?.data?.data?.max_allowed_now ?? 0,
          usage: e?.response?.data?.data?.usage ?? {},
        });
      } else {
        showError('Error', e?.response?.data?.message || 'Could not create accounts.');
      }
    } finally { setLoadingDynamic(false); }
  };

  const copy = async (val: string) => {
    await Clipboard.setStringAsync(val);
    setCopied(val);
    setTimeout(() => setCopied(null), 2000);
  };

  return (
    <View style={styles.screen}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backBtn}>
          <Ionicons name="arrow-back" size={22} color={colors.textPrimary} />
        </TouchableOpacity>
        <Text style={styles.title}>Fund Wallet</Text>
        <View style={{ width: 22 }} />
      </View>

      <ScrollView contentContainerStyle={{ padding: 20, paddingBottom: 40 }}>
        {!loadingStatic && staticAccounts.length > 0 && (
          <View style={[styles.section, { backgroundColor: colors.card }]}>
            <View style={styles.sectionHeaderRow}>
              <Ionicons name="checkmark-circle" size={20} color={colors.success} />
              <Text style={[styles.sectionTitle, { color: colors.textPrimary }]}>Your Permanent Accounts</Text>
            </View>
            {staticAccounts.map((a, i) => (
              <View key={i} style={[styles.accountBox, { backgroundColor: colors.backgroundSecondary }]}>
                <View style={{ flex: 1 }}>
                  <Text style={{ fontSize: 11, color: colors.textMuted }}>{a.bank_name}</Text>
                  <Text style={{ fontFamily: 'monospace', fontSize: 18, fontWeight: '700', color: colors.textPrimary }}>
                    {a.account_number}
                  </Text>
                  <Text style={{ fontSize: 12, color: colors.textSecondary, marginTop: 2 }}>{a.account_name}</Text>
                  <View style={[styles.feePill, { backgroundColor: colors.warning + '20' }]}>
                    <Text style={{ fontSize: 10, fontWeight: '600', color: colors.warning }}>Fee: {a.fee_percent}%</Text>
                  </View>
                </View>
                <TouchableOpacity onPress={() => copy(a.account_number)} style={styles.copyBtn}>
                  <Ionicons name={copied === a.account_number ? 'checkmark-circle' : 'copy-outline'} size={22} color={colors.primary} />
                </TouchableOpacity>
              </View>
            ))}
          </View>
        )}

        {!loadingStatic && staticAccounts.length === 0 && (
          <View style={[styles.section, { backgroundColor: colors.card }]}>
            <View style={styles.sectionHeaderRow}>
              <Ionicons name="business-outline" size={22} color={colors.primary} />
              <Text style={[styles.sectionTitle, { color: colors.textPrimary }]}>Get a permanent account</Text>
            </View>
            <Text style={{ fontSize: 13, color: colors.textSecondary, marginVertical: 8 }}>
              Save it, reuse it, no codes needed each time. The CBN requires <Text style={{ fontWeight: '700' }}>BVN verification</Text> before we can issue a permanent account number.
            </Text>
            <TouchableOpacity
              onPress={() => navigation.navigate('AccountVerification')}
              style={[styles.primaryBtn, { backgroundColor: colors.primary }]}
            >
              <Ionicons name="shield-checkmark" size={16} color="#fff" />
              <Text style={{ color: '#fff', fontWeight: '600', marginLeft: 8 }}>Verify BVN to unlock</Text>
            </TouchableOpacity>
            <Text style={{ fontSize: 11, color: colors.textMuted, textAlign: 'center', marginTop: 8 }}>
              Not ready to share your BVN? Use a one-time account below.
            </Text>
          </View>
        )}

        {!loadingStatic && staticAccounts.length === 0 && (
          <TouchableOpacity
            onPress={generatePermanent}
            disabled={generating}
            style={[styles.secondaryAction, { borderColor: colors.primary }]}
          >
            {generating ? <ActivityIndicator color={colors.primary} /> : (
              <>
                <Ionicons name="add-circle-outline" size={18} color={colors.primary} />
                <Text style={{ color: colors.primary, fontWeight: '600', marginLeft: 8 }}>Generate Permanent Account</Text>
              </>
            )}
          </TouchableOpacity>
        )}

        <View style={[styles.section, { backgroundColor: colors.card }]}>
          <Text style={[styles.sectionTitle, { color: colors.textPrimary }]}>
            {staticAccounts.length > 0 ? 'Or fund with a one-time account' : 'Fund with a one-time account'}
          </Text>
          <Text style={{ fontSize: 13, color: colors.textSecondary, marginBottom: 12 }}>
            Enter the amount you want to fund — we'll give you a temporary account number.
          </Text>

          <View style={[styles.amountInput, { borderColor: colors.primary }]}>
            <Text style={{ fontSize: 20, color: colors.textPrimary, fontWeight: '700' }}>₦</Text>
            <TextInput
              value={amount}
              onChangeText={(t) => { setAmount(t); setLimitIssue(null); }}
              keyboardType="numeric"
              placeholder="0.00"
              placeholderTextColor={colors.textMuted}
              style={{ flex: 1, fontSize: 20, fontWeight: '700', color: colors.textPrimary, marginLeft: 8 }}
            />
          </View>

          {limitIssue && (
            <View style={[styles.warnBox, { backgroundColor: '#FEF3F2', borderColor: '#FCA5A5', marginTop: 12 }]}>
              <Ionicons name="warning" size={18} color="#DC2626" style={{ marginTop: 1 }} />
              <View style={{ flex: 1, marginLeft: 8 }}>
                <Text style={{ fontSize: 13, fontWeight: '600', color: '#991B1B' }}>{limitIssue.reason}</Text>
                {limitIssue.max_allowed_now > 0 && (
                  <Text style={{ fontSize: 12, color: '#B91C1C', marginTop: 4 }}>
                    Max you can fund right now: ₦{formatAmount(limitIssue.max_allowed_now.toString())}
                  </Text>
                )}
                {limitIssue.usage?.daily_remaining !== undefined && (
                  <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginTop: 8 }}>
                    <View>
                      <Text style={{ fontSize: 10, color: '#6B7280' }}>Daily left</Text>
                      <Text style={{ fontSize: 12, fontWeight: '700', color: '#111827' }}>
                        ₦{formatAmount(limitIssue.usage.daily_remaining.toString())}
                      </Text>
                    </View>
                    <View>
                      <Text style={{ fontSize: 10, color: '#6B7280' }}>Weekly left</Text>
                      <Text style={{ fontSize: 12, fontWeight: '700', color: '#111827' }}>
                        ₦{formatAmount(limitIssue.usage.weekly_remaining.toString())}
                      </Text>
                    </View>
                    <View>
                      <Text style={{ fontSize: 10, color: '#6B7280' }}>Monthly left</Text>
                      <Text style={{ fontSize: 12, fontWeight: '700', color: '#111827' }}>
                        ₦{formatAmount(limitIssue.usage.monthly_remaining.toString())}
                      </Text>
                    </View>
                  </View>
                )}
                <TouchableOpacity onPress={() => navigation.navigate('AccountVerification')} style={{ marginTop: 8 }}>
                  <Text style={{ fontSize: 12, color: colors.primary, fontWeight: '600' }}>Upgrade to fund more →</Text>
                </TouchableOpacity>
              </View>
            </View>
          )}

          <TouchableOpacity
            onPress={submitAmount}
            disabled={loadingDynamic}
            style={[styles.primaryBtn, { backgroundColor: colors.primary, marginTop: 12 }]}
          >
            {loadingDynamic ? <ActivityIndicator color="#fff" /> : (
              <Text style={{ color: '#fff', fontWeight: '600' }}>Get One-time Account</Text>
            )}
          </TouchableOpacity>
        </View>

        {showDynamic && dynamicAccounts.length > 0 && (
          <View style={[styles.section, { backgroundColor: colors.card, marginTop: 12 }]}>
            <View style={[styles.warnBox, { backgroundColor: colors.warning + '15', borderColor: colors.warning + '40' }]}>
              <Ionicons name="warning-outline" size={16} color={colors.warning} />
              <Text style={{ fontSize: 11, color: colors.warning, flex: 1, marginLeft: 6 }}>
                Transfer the exact amount. Each account is single-use and expires in 30 minutes.
              </Text>
            </View>
            {dynamicAccounts.map((a, i) => (
              <View key={i} style={[styles.accountBox, { backgroundColor: colors.backgroundSecondary }]}>
                <View style={{ flex: 1 }}>
                  <Text style={{ fontSize: 11, color: colors.textMuted }}>{a.bank_name}</Text>
                  <Text style={{ fontFamily: 'monospace', fontSize: 18, fontWeight: '700', color: colors.textPrimary }}>
                    {a.account_number}
                  </Text>
                  <Text style={{ fontSize: 12, color: colors.textSecondary, marginTop: 2 }}>{a.account_name}</Text>
                  <Text style={{ fontSize: 13, fontWeight: '700', color: colors.primary, marginTop: 4 }}>
                    Amount: ₦{formatAmount((a.amount || 0).toString())}
                  </Text>
                  <View style={[styles.feePill, { backgroundColor: colors.primary + '15' }]}>
                    <Text style={{ fontSize: 10, fontWeight: '600', color: colors.primary }}>Fee: {a.fee_percent}%</Text>
                  </View>
                </View>
                <TouchableOpacity onPress={() => copy(a.account_number)} style={styles.copyBtn}>
                  <Ionicons name={copied === a.account_number ? 'checkmark-circle' : 'copy-outline'} size={22} color={colors.primary} />
                </TouchableOpacity>
              </View>
            ))}

            {remaining && (remaining.daily !== null || remaining.weekly !== null || remaining.monthly !== null) && (
              <View style={{ marginTop: 12, padding: 10, backgroundColor: colors.backgroundSecondary, borderRadius: 10 }}>
                <Text style={{ fontSize: 10, fontWeight: '700', color: colors.textMuted, marginBottom: 6 }}>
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
            )}
          </View>
        )}
      </ScrollView>
    </View>
  );
}

const makeStyles = (colors: any) => StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.background },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', padding: 20, paddingTop: 60 },
  backBtn: { padding: 4 },
  title: { fontSize: 18, fontFamily: 'Poppins-SemiBold', color: colors.textPrimary },
  section: { borderRadius: 16, padding: 16, marginBottom: 12 },
  sectionHeaderRow: { flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 8 },
  sectionTitle: { fontSize: 15, fontWeight: '700' },
  accountBox: { flexDirection: 'row', alignItems: 'center', padding: 12, borderRadius: 12, marginTop: 8 },
  copyBtn: { padding: 8 },
  feePill: { alignSelf: 'flex-start', paddingHorizontal: 8, paddingVertical: 3, borderRadius: 6, marginTop: 6 },
  amountInput: { flexDirection: 'row', alignItems: 'center', borderWidth: 2, borderRadius: 12, padding: 14 },
  primaryBtn: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', padding: 14, borderRadius: 12 },
  secondaryAction: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', padding: 14, borderRadius: 12, borderWidth: 1.5, marginBottom: 12 },
  warnBox: { flexDirection: 'row', alignItems: 'flex-start', padding: 10, borderRadius: 10, borderWidth: 1, marginBottom: 10 },
});