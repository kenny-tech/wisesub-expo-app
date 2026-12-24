import { Ionicons } from '@expo/vector-icons';
import * as Clipboard from 'expo-clipboard';
import React, { useEffect, useState } from 'react';
import {
  ScrollView, Share, StyleSheet, Text,
  TouchableOpacity, View,
} from 'react-native';
import { formatAmount } from '../helper/util';
import { useTheme } from '../theme/ThemeContext';

const formatNuban = (n: string) =>
  /^\d{10}$/.test(n) ? n.replace(/(\d{4})(\d{3})(\d{3})/, '$1 $2 $3') : n;

export default function OneTimeAccounts({ navigation, route }: { navigation: any; route: any }) {
  const { colors } = useTheme();
  const styles = makeStyles(colors);

  const { accounts = [], amount = 0, remaining = null } = route.params || {};

  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const [now, setNow] = useState(Date.now());

  useEffect(() => {
    const t = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(t);
  }, []);

  const copy = async (val: string, key: string) => {
    await Clipboard.setStringAsync(val);
    setCopiedKey(key);
    setTimeout(() => setCopiedKey(null), 2000);
  };

  const timeLeftLabel = (expiresAt?: string) => {
    if (!expiresAt) return null;
    const diff = new Date(expiresAt).getTime() - now;
    if (diff <= 0) return 'Expired';
    const mins = Math.floor(diff / 60000);
    const secs = Math.floor((diff % 60000) / 1000);
    return `${mins}m ${secs}s left`;
  };

  /**
   * Provider fee label.
   * Payvessel → "Fee: ₦30 flat"
   * Fincra    → "Fee: 1%"
   * Monnify   → "Fee: 1.5%"
   */
  const feeLabel = (a: any): string => {
    if (a.fee_type === 'flat') {
      const v = Number(a.fee_value || 0);
      return `Fee: ₦${Number.isInteger(v) ? v.toLocaleString() : v.toFixed(2)} flat`;
    }
    const pct = Number(a.fee_percent ?? a.fee_value ?? 0);
    return `Fee: ${pct}%`;
  };

  /**
   * How much will land in the wallet after the provider fee.
   * Prefers the backend-computed `expected_credit`; falls back to
   * computing locally from fee_type / fee_value / fee_percent.
   */
  const expectedCredit = (a: any, fallbackAmount: number): number => {
    if (typeof a.expected_credit === 'number' && a.expected_credit > 0) {
      return a.expected_credit;
    }
    const amt = Number(a.amount || fallbackAmount);
    if (a.fee_type === 'flat') {
      return Math.max(0, amt - Number(a.fee_value || 0));
    }
    const pct = Number(a.fee_percent || 0);
    return Math.max(0, amt - (amt * pct) / 100);
  };

  return (
    <View style={styles.screen}>
      {/* Uniform header — matches ChangePassword */}
      <View style={styles.header}>
        <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backButton}>
          <Ionicons name="arrow-back" size={24} color={colors.textPrimary} />
        </TouchableOpacity>
        <Text style={styles.title}>One-time Accounts</Text>
        <View style={styles.placeholder} />
      </View>

      <ScrollView
        contentContainerStyle={{ paddingHorizontal: 20, paddingBottom: 60 }}
        showsVerticalScrollIndicator={false}
      >
        {/* Warning + fee notice */}
        <View style={styles.warningBanner}>
          <Ionicons name="warning" size={18} color="#B45309" style={{ marginTop: 1 }} />
          <View style={{ flex: 1, marginLeft: 8 }}>
            <Text style={{ fontSize: 13, color: '#92400E', lineHeight: 18 }}>
              Transfer exactly ₦{formatAmount(Number(amount).toString())} to ONE account below.
              Each is single-use and expires in 30 minutes.
            </Text>
            <View style={styles.feeDivider} />
            <Text style={{ fontSize: 12, color: '#92400E', lineHeight: 17 }}>
              A transaction fee is deducted by the payment provider. Your wallet
              will be credited with the amount <Text style={{ fontWeight: '700' }}>minus the fee</Text>.
            </Text>
          </View>
        </View>

        {/* Account cards */}
        <View style={{ gap: 12, marginTop: 16 }}>
          {accounts.map((a: any, i: number) => {
            const amtVal = String(a.amount || amount);
            const amt = Number(amtVal);
            const creditAmt = expectedCredit(a, Number(amount));

            const accKey = `acc-${a.account_number}-${i}`;
            const amtKey = `amt-${a.account_number}-${i}`;
            const expiry = timeLeftLabel(a.expires_at);

            return (
              <View
                key={i}
                style={[styles.card, { backgroundColor: colors.card, borderColor: colors.divider }]}
              >
                {/* Bank name + expiry chip */}
                <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
                  <Text style={{ fontSize: 13, fontWeight: '700', color: colors.textSecondary }}>
                    {a.bank_name}
                  </Text>
                  {expiry && (
                    <View style={[
                      styles.expiryChip,
                      { backgroundColor: expiry === 'Expired' ? '#FEE2E2' : colors.primary + '20' },
                    ]}>
                      <Text style={{
                        fontSize: 11,
                        fontWeight: '700',
                        color: expiry === 'Expired' ? '#991B1B' : colors.primary,
                      }}>
                        {expiry}
                      </Text>
                    </View>
                  )}
                </View>

                {/* Account number + copy */}
                <View style={{ flexDirection: 'row', alignItems: 'center', marginTop: 10 }}>
                  <Text style={{
                    fontFamily: 'monospace', fontSize: 22, fontWeight: '800',
                    color: colors.textPrimary, flex: 1, letterSpacing: 1,
                  }}>
                    {formatNuban(a.account_number)}
                  </Text>
                  <TouchableOpacity
                    onPress={() => copy(a.account_number, accKey)}
                    style={[styles.copyBtn, { backgroundColor: colors.backgroundSecondary }]}
                  >
                    <Ionicons
                      name={copiedKey === accKey ? 'checkmark-circle' : 'copy-outline'}
                      size={20}
                      color={copiedKey === accKey ? '#16A34A' : colors.primary}
                    />
                    <Text style={{ fontSize: 11, fontWeight: '700', marginLeft: 4, color: colors.textSecondary }}>
                      {copiedKey === accKey ? 'Copied' : 'Copy'}
                    </Text>
                  </TouchableOpacity>
                </View>

                <Text style={{ fontSize: 13, color: colors.textSecondary, marginTop: 4 }}>
                  {/* {a.account_name} */}
                  Smartverse Technologies Limited
                </Text>

                {/* Amount + fee row */}
                <View style={{ flexDirection: 'row', alignItems: 'center', marginTop: 14, flexWrap: 'wrap', gap: 8 }}>
                  <View style={[styles.tag, { backgroundColor: colors.primary + '15', flexDirection: 'row', alignItems: 'center', gap: 6 }]}>
                    <Text style={{ fontSize: 13, fontWeight: '700', color: colors.primary }}>
                      Amount to send: ₦{formatAmount(amtVal)}
                    </Text>
                    <TouchableOpacity
                      onPress={() => copy(amtVal, amtKey)}
                      style={{ padding: 2 }}
                    >
                      <Ionicons
                        name={copiedKey === amtKey ? 'checkmark-circle' : 'copy-outline'}
                        size={16}
                        color={copiedKey === amtKey ? '#16A34A' : colors.primary}
                      />
                    </TouchableOpacity>
                  </View>
                  <View style={[styles.tag, { backgroundColor: '#FEF3C7' }]}>
                    <Text style={{ fontSize: 12, fontWeight: '700', color: '#B45309' }}>
                      {feeLabel(a)}
                    </Text>
                  </View>
                </View>

                {/* Net wallet credit */}
                {/* {creditAmt > 0 && (
                  <View style={[styles.netRow, { borderTopColor: colors.divider }]}>
                    <Text style={{ fontSize: 12, color: colors.textSecondary, flex: 1 }}>
                      You'll receive in your wallet
                    </Text>
                    <Text style={{ fontSize: 15, fontWeight: '800', color: colors.textPrimary }}>
                      ₦{formatAmount(creditAmt.toString())}
                    </Text>
                  </View>
                )} */}

                {/* Share button */}
                <TouchableOpacity
                  onPress={() =>
                    Share.share({
                      message: `${a.bank_name}\nAccount: ${a.account_number}\nName: ${a.account_name}\nAmount: ₦${formatAmount(amtVal)}`,
                    })
                  }
                  style={[styles.shareBtn, { borderColor: colors.divider }]}
                >
                  <Ionicons name="share-outline" size={16} color={colors.textSecondary} />
                  <Text style={{ fontSize: 13, fontWeight: '600', color: colors.textSecondary, marginLeft: 6 }}>
                    Share these details
                  </Text>
                </TouchableOpacity>
              </View>
            );
          })}
        </View>

        <Text style={{ fontSize: 12, color: colors.textMuted, textAlign: 'center', marginTop: 16, lineHeight: 18 }}>
          Once you've transferred the exact amount, your wallet will be credited automatically with the net amount.
          You can tap back to return here anytime before the accounts expire.
        </Text>
      </ScrollView>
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
  warningBanner: {
    flexDirection: 'row', alignItems: 'flex-start',
    backgroundColor: '#FEF3C7', borderRadius: 10, padding: 12,
  },
  feeDivider: {
    height: 1, backgroundColor: '#FDE68A', marginVertical: 8,
  },
  card: { borderRadius: 16, borderWidth: 1, padding: 16 },
  expiryChip: { paddingHorizontal: 8, paddingVertical: 3, borderRadius: 8 },
  copyBtn: {
    flexDirection: 'row', alignItems: 'center',
    paddingHorizontal: 10, paddingVertical: 6, borderRadius: 8,
  },
  tag: { paddingHorizontal: 10, paddingVertical: 6, borderRadius: 8 },
  netRow: {
    flexDirection: 'row', alignItems: 'center',
    marginTop: 12, paddingTop: 12, borderTopWidth: 1,
  },
  shareBtn: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'center',
    paddingVertical: 10, borderRadius: 10, borderWidth: 1, marginTop: 12,
  },
  remainingCard: { borderRadius: 12, padding: 14, marginTop: 16 },
});