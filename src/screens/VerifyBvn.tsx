import { Ionicons } from '@expo/vector-icons';
import DateTimePicker, { DateTimePickerEvent } from '@react-native-community/datetimepicker';
import React, { useState } from 'react';
import {
  ActivityIndicator, KeyboardAvoidingView, Modal, Platform,
  ScrollView, StyleSheet, Text, TextInput, TouchableOpacity, View,
} from 'react-native';
import { walletService } from '../services/walletService';
import { useTheme } from '../theme/ThemeContext';
import { showError, showSuccess } from '../utils/toast';

export default function VerifyBvn({ navigation }: { navigation: any }) {
  const { colors } = useTheme();
  const styles = makeStyles(colors);
  const [form, setForm] = useState({ bvn: '', name: '', dateOfBirth: '', mobileNo: '' });
  const [dobDate, setDobDate] = useState<Date | null>(null);
  const [showDatePicker, setShowDatePicker] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const formatDateForApi = (date: Date) => {
    const y = date.getFullYear();
    const m = String(date.getMonth() + 1).padStart(2, '0');
    const d = String(date.getDate()).padStart(2, '0');
    return `${y}-${m}-${d}`;
  };

  const formatDateForDisplay = (date: Date) =>
    date.toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' });

  const handleDateChange = (event: DateTimePickerEvent, selectedDate?: Date) => {
    if (Platform.OS === 'android') setShowDatePicker(false);
    if (event.type === 'set' && selectedDate) {
      setDobDate(selectedDate);
      setForm({ ...form, dateOfBirth: formatDateForApi(selectedDate) });
    }
  };

  const submit = async () => {
    if (form.bvn.length !== 11) return showError('Invalid BVN', 'BVN must be 11 digits.');
    if (!form.name.trim()) return showError('Missing name', 'Enter your full name as on BVN.');
    if (!form.dateOfBirth) return showError('Missing date of birth', 'Please select your date of birth.');
    if (form.mobileNo.length !== 11) return showError('Invalid phone', 'Enter 11-digit phone number.');

    setSubmitting(true);
    try {
      await walletService.verifyBvn(form);
      showSuccess('BVN Verified', 'Your BVN has been verified successfully.');
      navigation.goBack();
    } catch (e: any) {
      showError('Verification failed', e?.response?.data?.message || 'Please check your details and try again.');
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
        {/* Uniform header */}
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

            {/* ── BVN ── */}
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

            {/* ── Full name ── */}
            <View style={styles.inputGroup}>
              <Text style={styles.label}>Full Name (as on BVN)</Text>
              <View style={[styles.inputContainer, { backgroundColor: colors.backgroundSecondary, borderColor: colors.divider }]}>
                <Ionicons name="person-outline" size={20} color={colors.textSecondary} />
                <TextInput
                  style={[styles.textInput, { color: colors.textPrimary }]}
                  value={form.name}
                  onChangeText={t => setForm({ ...form, name: t })}
                  placeholder="SAMUEL PETER"
                  placeholderTextColor={colors.textMuted}
                  autoCapitalize="characters"
                />
              </View>
            </View>

            {/* ── Date of birth ── */}
            <View style={styles.inputGroup}>
              <Text style={styles.label}>Date of Birth</Text>
              <TouchableOpacity
                activeOpacity={0.8}
                onPress={() => setShowDatePicker(true)}
                style={[styles.inputContainer, { backgroundColor: colors.backgroundSecondary, borderColor: colors.divider }]}
              >
                <Ionicons name="calendar-outline" size={20} color={colors.textSecondary} />
                <Text style={{ color: dobDate ? colors.textPrimary : colors.textMuted, fontSize: 15, flex: 1 }}>
                  {dobDate ? formatDateForDisplay(dobDate) : 'Select date of birth'}
                </Text>
              </TouchableOpacity>

              {Platform.OS === 'android' && showDatePicker && (
                <DateTimePicker
                  value={dobDate || new Date(1995, 0, 1)}
                  mode="date"
                  display="default"
                  maximumDate={new Date()}
                  minimumDate={new Date(1900, 0, 1)}
                  onChange={handleDateChange}
                />
              )}

              {Platform.OS === 'ios' && (
                <Modal visible={showDatePicker} transparent animationType="slide" onRequestClose={() => setShowDatePicker(false)}>
                  <TouchableOpacity style={styles.modalOverlay} activeOpacity={1} onPress={() => setShowDatePicker(false)}>
                    <View style={[styles.modalSheet, { backgroundColor: colors.card }]}>
                      <View style={styles.modalHeader}>
                        <Text style={[styles.modalTitle, { color: colors.textPrimary }]}>Select Date of Birth</Text>
                        <TouchableOpacity onPress={() => setShowDatePicker(false)}>
                          <Text style={{ color: colors.primary, fontWeight: '700' }}>Done</Text>
                        </TouchableOpacity>
                      </View>
                      <DateTimePicker
                        value={dobDate || new Date(1995, 0, 1)}
                        mode="date"
                        display="spinner"
                        maximumDate={new Date()}
                        minimumDate={new Date(1900, 0, 1)}
                        onChange={handleDateChange}
                        textColor={colors.textPrimary}
                      />
                    </View>
                  </TouchableOpacity>
                </Modal>
              )}
            </View>

            {/* ── Mobile ── */}
            <View style={styles.inputGroup}>
              <Text style={styles.label}>Mobile Number</Text>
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

            <TouchableOpacity style={[styles.btn, { backgroundColor: colors.primary }]} onPress={submit} disabled={submitting}>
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

  // ── Input group (matches ChangePassword) ──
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
  modalOverlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.5)', justifyContent: 'flex-end' },
  modalSheet: { borderTopLeftRadius: 20, borderTopRightRadius: 20, paddingBottom: 30 },
  modalHeader: {
    flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center',
    paddingHorizontal: 20, paddingVertical: 14, borderBottomWidth: 1, borderBottomColor: 'rgba(255,255,255,0.08)',
  },
  modalTitle: { fontSize: 16, fontWeight: '700' },
});