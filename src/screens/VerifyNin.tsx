import { Ionicons } from '@expo/vector-icons';
import React, { useState } from 'react';
import {
    ActivityIndicator, KeyboardAvoidingView, Platform, ScrollView,
    StyleSheet, Text, TextInput, TouchableOpacity, View,
} from 'react-native';
import { walletService } from '../services/walletService';
import { useTheme } from '../theme/ThemeContext';
import { showError, showSuccess } from '../utils/toast';

export default function VerifyNin({ navigation }: { navigation: any }) {
  const { colors } = useTheme();
  const styles = makeStyles(colors);
  const [nin, setNin] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const submit = async () => {
    if (nin.length !== 11) return showError('Invalid NIN', 'NIN must be 11 digits.');
    setSubmitting(true);
    try {
      await walletService.verifyNin(nin);
      showSuccess('NIN Verified', 'Your NIN has been verified successfully.');
      navigation.goBack();
    } catch (e: any) {
      showError('Verification failed', e?.response?.data?.message || 'Please check your NIN and try again.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <KeyboardAvoidingView style={styles.screen} behavior={Platform.OS === 'ios' ? 'padding' : 'height'}>
      {/* Uniform header */}
      <View style={styles.header}>
        <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backButton}>
          <Ionicons name="arrow-back" size={24} color={colors.textPrimary} />
        </TouchableOpacity>
        <Text style={styles.title}>Verify NIN</Text>
        <View style={styles.placeholder} />
      </View>

      <ScrollView
        contentContainerStyle={{ paddingHorizontal: 20, paddingBottom: 80 }}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        <View style={[styles.card, { backgroundColor: colors.card }]}>
          <Text style={[styles.label, { color: colors.textSecondary }]}>Your 11-digit NIN</Text>
          <TextInput
            style={[styles.input, { backgroundColor: colors.backgroundSecondary, color: colors.textPrimary }]}
            keyboardType="number-pad" maxLength={11}
            value={nin}
            onChangeText={t => setNin(t.replace(/\D/g, ''))}
            placeholder="94646622685"
            placeholderTextColor={colors.textMuted}
          />

          <View style={[styles.note, { backgroundColor: colors.primary + '15' }]}>
            <Ionicons name="lock-closed" size={14} color={colors.primary} />
            <Text style={{ color: colors.textSecondary, fontSize: 12, flex: 1, marginLeft: 8 }}>
              Your NIN is verified securely and used only for identity confirmation.
            </Text>
          </View>

          <TouchableOpacity style={[styles.btn, { backgroundColor: colors.primary }]} onPress={submit} disabled={submitting}>
            {submitting ? <ActivityIndicator color="#fff" /> : <Text style={styles.btnText}>Verify NIN</Text>}
          </TouchableOpacity>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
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
  card: { borderRadius: 16, padding: 18 },
  label: { fontSize: 13, marginBottom: 6 },
  input: { borderRadius: 10, padding: 14, fontSize: 15 },
  note: { flexDirection: 'row', alignItems: 'center', padding: 10, borderRadius: 10, marginTop: 14 },
  btn: { padding: 15, borderRadius: 12, alignItems: 'center', marginTop: 20 },
  btnText: { color: '#fff', fontWeight: '700', fontSize: 15 },
});