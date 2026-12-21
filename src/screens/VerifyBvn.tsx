import { Ionicons } from '@expo/vector-icons';
import React, { useState } from 'react';
import {
  ActivityIndicator, KeyboardAvoidingView, Platform, ScrollView,
  StyleSheet, Text, TextInput, TouchableOpacity, View,
} from 'react-native';
import SimpleDatePicker from '../components/SimpleDatePicker';
import { profileService } from '../services/profileService';
import { useTheme } from '../theme/ThemeContext';
import { showError, showSuccess } from '../utils/toast';

export default function VerifyBvn({ navigation }: { navigation: any }) {
  const { colors } = useTheme();
  const styles = makeStyles(colors);
  const [form, setForm] = useState({ bvn: '', name: '', dateOfBirth: '', mobileNo: '' });
  const [dobDate, setDobDate] = useState<Date | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const formatDateForApi = (date: Date) => {
    const y = date.getFullYear();
    const m = String(date.getMonth() + 1).padStart(2, '0');
    const d = String(date.getDate()).padStart(2, '0');
    return `${y}-${m}-${d}`;
  };

  const handleDateSelected = (date: Date) => {
    setDobDate(date);
    setForm({ ...form, dateOfBirth: formatDateForApi(date) });
  };

  const submit = async () => {
    const payload = {
      bvn: form.bvn.trim(),
      name: form.name.trim(),
      dateOfBirth: form.dateOfBirth.trim(),
      mobileNo: form.mobileNo.trim(),
    };

    if (payload.bvn.length !== 11) {
      return showError('Invalid BVN', 'BVN must be 11 digits.');
    }

    if (!payload.name) {
      return showError('Missing name', 'Enter your full name as on BVN.');
    }

    if (!payload.dateOfBirth) {
      return showError('Missing date of birth', 'Please select your date of birth.');
    }

    if (payload.mobileNo.length !== 11) {
      return showError('Invalid phone', 'Enter 11-digit phone number.');
    }

    setSubmitting(true);

    try {
      await profileService.verifyBvn(payload);

      showSuccess('BVN Verified', 'Your BVN has been verified successfully.');
      navigation.goBack();
    } catch (e: any) {
      // handleApiError throws the unwrapped response body → e.message is the server message
      showError('Verification failed', e?.message || 'Please check your details and try again.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <View style={styles.screen}>
      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        keyboardVerticalOffset={Platform.OS === 'ios' ? 90 : 0}
      >
        <View style={styles.header}>
          <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backButton}>
            <Ionicons name="arrow-back" size={24} color={colors.textPrimary} />
          </TouchableOpacity>
          <Text style={styles.title}>Verify BVN</Text>
          <View style={styles.placeholder} />
        </View>

        <ScrollView
          style={{ flex: 1, backgroundColor: colors.background }}
          contentContainerStyle={{ paddingHorizontal: 20, paddingBottom: 80 }}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          <View style={[styles.card, { backgroundColor: colors.card }]}>

            {/* BVN */}
            <View style={styles.inputGroup}>
              <Text style={styles.label}>BVN (11 digits)</Text>
              <View style={[styles.inputContainer, { backgroundColor: colors.backgroundSecondary, borderColor: colors.divider }]}>
                <Ionicons name="card-outline" size={20} color={colors.textSecondary} />
                <TextInput
                  style={[styles.textInput, { color: colors.textPrimary }]}
                  keyboardType="number-pad"
                  maxLength={11}
                  value={form.bvn}
                  onChangeText={t => setForm({ ...form, bvn: t.replace(/\D/g, '') })}
                  placeholder="22222222222"
                  placeholderTextColor={colors.textMuted}
                />
              </View>
            </View>

            {/* Full name */}
            <View style={styles.inputGroup}>
              <Text style={styles.label}>Full Name (as on BVN)</Text>
              <View style={[styles.inputContainer, { backgroundColor: colors.backgroundSecondary, borderColor: colors.divider }]}>
                <Ionicons name="person-outline" size={20} color={colors.textSecondary} />
                <TextInput
                  style={[styles.textInput, { color: colors.textPrimary }]}
                  value={form.name}
                  onChangeText={t => setForm({ ...form, name: t })}
                  placeholder="FEMI JOHN AYO"
                  placeholderTextColor={colors.textMuted}
                  autoCapitalize="characters"
                />
              </View>
            </View>

            {/* Date of birth */}
            <View style={styles.inputGroup}>
              <Text style={styles.label}>Date of Birth</Text>
              <SimpleDatePicker
                value={dobDate}
                onChange={handleDateSelected}
                colors={colors}
                minYear={1900}
                maxYear={new Date().getFullYear()}
              />
            </View>

            {/* Mobile */}
            <View style={styles.inputGroup}>
              <Text style={styles.label}>Mobile Number (registered with BVN)</Text>
              <View style={[styles.inputContainer, { backgroundColor: colors.backgroundSecondary, borderColor: colors.divider }]}>
                <Ionicons name="call-outline" size={20} color={colors.textSecondary} />
                <TextInput
                  style={[styles.textInput, { color: colors.textPrimary }]}
                  keyboardType="phone-pad"
                  maxLength={11}
                  value={form.mobileNo}
                  onChangeText={t => setForm({ ...form, mobileNo: t.replace(/\D/g, '') })}
                  placeholder="08142223149"
                  placeholderTextColor={colors.textMuted}
                />
              </View>
            </View>

            <View style={[styles.note, { backgroundColor: colors.primary + '15' }]}>
              <Ionicons name="lock-closed" size={14} color={colors.primary} />
              <Text style={{ color: colors.textSecondary, fontSize: 12, flex: 1, marginLeft: 8 }}>
                Your BVN is verified securely and used only for identity confirmation.
              </Text>
            </View>

            <TouchableOpacity
              style={[styles.btn, { backgroundColor: colors.primary }]}
              onPress={submit}
              disabled={submitting}
            >
              {submitting ? <ActivityIndicator color="#fff" /> : <Text style={styles.btnText}>Verify BVN</Text>}
            </TouchableOpacity>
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
  card: { borderRadius: 16, padding: 18 },
  inputGroup: { marginBottom: 16 },
  label: {
    fontSize: 13,
    fontFamily: 'Poppins-Medium',
    color: colors.textSecondary,
    marginBottom: 8,
  },
  inputContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    height: 54,
    paddingHorizontal: 16,
    borderRadius: 12,
    borderWidth: 1,
    gap: 10,
  },
  textInput: {
    flex: 1,
    fontSize: 15,
    height: '100%',
    paddingVertical: 0,
  },
  note: { flexDirection: 'row', alignItems: 'center', padding: 10, borderRadius: 10, marginTop: 4 },
  btn: { padding: 15, borderRadius: 12, alignItems: 'center', marginTop: 20 },
  btnText: { color: '#fff', fontWeight: '700', fontSize: 15 },
});