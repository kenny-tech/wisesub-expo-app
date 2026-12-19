import React, { useEffect, useRef, useState } from 'react';
import {
  Modal, Pressable, ScrollView, StyleSheet, Text,
  TouchableOpacity, View,
} from 'react-native';

const ITEM_HEIGHT = 52;
const MONTH_NAMES_SHORT = [
  'Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec',
];
const MONTH_NAMES_FULL = [
  'January','February','March','April','May','June',
  'July','August','September','October','November','December',
];

interface Option {
  label: string;
  value: number;
}

interface PickerModalProps {
  visible: boolean;
  title: string;
  options: Option[];
  selectedValue: number;
  onSelect: (value: number) => void;
  onClose: () => void;
  colors: any;
}

function PickerModal({
  visible, title, options, selectedValue, onSelect, onClose, colors,
}: PickerModalProps) {
  const scrollRef = useRef<ScrollView>(null);
  const didAutoScroll = useRef(false);

  const selectedIndex = options.findIndex((o) => o.value === selectedValue);

  // Reset the flag each time the modal opens so auto-scroll runs again
  useEffect(() => {
    if (visible) {
      didAutoScroll.current = false;
    }
  }, [visible]);

  // Scroll to the selected item once the content is laid out.
  // Uses setTimeout(60) so the modal has time to mount.
  const handleAutoScroll = () => {
    if (didAutoScroll.current || selectedIndex < 0) return;
    didAutoScroll.current = true;
    setTimeout(() => {
      try {
        const y = Math.max(0, (selectedIndex - 2) * ITEM_HEIGHT);
        scrollRef.current?.scrollTo({ y, animated: false });
      } catch {
        // Safe — no rethrow, scroll is cosmetic
      }
    }, 60);
  };

  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      statusBarTranslucent
      onRequestClose={onClose}
    >
      <View style={styles.overlay}>
        {/* Backdrop — tap outside to close. Pressable, not TouchableOpacity,
            so it doesn't become a gesture responder that blocks scroll. */}
        <Pressable style={{ flex: 1 }} onPress={onClose} />

        <View style={[styles.sheet, { backgroundColor: colors.card }]}>
          <View style={[styles.sheetHeader, { borderBottomColor: colors.divider }]}>
            <TouchableOpacity
              onPress={onClose}
              hitSlop={{ top: 12, bottom: 12, left: 12, right: 12 }}
            >
              <Text style={{ color: colors.textSecondary, fontSize: 15 }}>Cancel</Text>
            </TouchableOpacity>
            <Text style={{ color: colors.textPrimary, fontWeight: '700', fontSize: 16 }}>
              {title}
            </Text>
            <View style={{ width: 55 }} />
          </View>

          <ScrollView
            ref={scrollRef}
            style={{ maxHeight: 360 }}
            showsVerticalScrollIndicator
            onContentSizeChange={handleAutoScroll}
            keyboardShouldPersistTaps="handled"
          >
            {options.map((opt) => {
              const selected = opt.value === selectedValue;
              return (
                <TouchableOpacity
                  key={opt.value}
                  activeOpacity={0.7}
                  style={[
                    styles.item,
                    {
                      height: ITEM_HEIGHT,
                      borderBottomColor: colors.divider,
                      backgroundColor: selected ? colors.primary + '15' : 'transparent',
                    },
                  ]}
                  onPress={() => {
                    onSelect(opt.value);
                    onClose();
                  }}
                >
                  <Text
                    style={{
                      fontSize: 16,
                      fontWeight: selected ? '700' : '400',
                      color: selected ? colors.primary : colors.textPrimary,
                    }}
                  >
                    {opt.label}
                  </Text>
                  {selected && (
                    <Text style={{ fontSize: 18, color: colors.primary }}>✓</Text>
                  )}
                </TouchableOpacity>
              );
            })}
          </ScrollView>
        </View>
      </View>
    </Modal>
  );
}

interface SimpleDatePickerProps {
  value: Date | null;
  onChange: (date: Date) => void;
  colors: any;
  minYear?: number;
  maxYear?: number;
}

export default function SimpleDatePicker({
  value,
  onChange,
  colors,
  minYear = 1900,
  maxYear = new Date().getFullYear(),
}: SimpleDatePickerProps) {
  const [showDay, setShowDay] = useState(false);
  const [showMonth, setShowMonth] = useState(false);
  const [showYear, setShowYear] = useState(false);

  const date = value || new Date(1995, 0, 1);
  const year = date.getFullYear();
  const month = date.getMonth();
  const day = date.getDate();

  const daysInMonth = new Date(year, month + 1, 0).getDate();

  const dayOptions: Option[] = Array.from({ length: daysInMonth }, (_, i) => ({
    label: String(i + 1),
    value: i + 1,
  }));

  const monthOptions: Option[] = MONTH_NAMES_FULL.map((name, i) => ({
    label: name,
    value: i,
  }));

  // Years descending — most recent at the top
  const yearOptions: Option[] = Array.from(
    { length: maxYear - minYear + 1 },
    (_, i) => ({ label: String(maxYear - i), value: maxYear - i })
  );

  // Clamp day when month/year changes (e.g. Feb 31 → Feb 28)
  const applyDate = (d: number, m: number, y: number) => {
    const maxDay = new Date(y, m + 1, 0).getDate();
    onChange(new Date(y, m, Math.min(d, maxDay)));
  };

  return (
    <>
      <View style={styles.row}>
        {/* Day */}
        <TouchableOpacity
          activeOpacity={0.7}
          onPress={() => setShowDay(true)}
          style={[
            styles.field,
            { flex: 1, backgroundColor: colors.backgroundSecondary, borderColor: colors.divider },
          ]}
        >
          <Text style={[styles.fieldLabel, { color: colors.textMuted }]}>Day</Text>
          <View style={styles.fieldRow}>
            <Text style={[styles.fieldValue, { color: colors.textPrimary }]}>
              {String(day).padStart(2, '0')}
            </Text>
            <Text style={[styles.chevron, { color: colors.textMuted }]}>▼</Text>
          </View>
        </TouchableOpacity>

        {/* Month */}
        <TouchableOpacity
          activeOpacity={0.7}
          onPress={() => setShowMonth(true)}
          style={[
            styles.field,
            { flex: 1, backgroundColor: colors.backgroundSecondary, borderColor: colors.divider },
          ]}
        >
          <Text style={[styles.fieldLabel, { color: colors.textMuted }]}>Month</Text>
          <View style={styles.fieldRow}>
            <Text style={[styles.fieldValue, { color: colors.textPrimary }]}>
              {MONTH_NAMES_SHORT[month]}
            </Text>
            <Text style={[styles.chevron, { color: colors.textMuted }]}>▼</Text>
          </View>
        </TouchableOpacity>

        {/* Year */}
        <TouchableOpacity
          activeOpacity={0.7}
          onPress={() => setShowYear(true)}
          style={[
            styles.field,
            { flex: 1, backgroundColor: colors.backgroundSecondary, borderColor: colors.divider },
          ]}
        >
          <Text style={[styles.fieldLabel, { color: colors.textMuted }]}>Year</Text>
          <View style={styles.fieldRow}>
            <Text style={[styles.fieldValue, { color: colors.textPrimary }]}>
              {year}
            </Text>
            <Text style={[styles.chevron, { color: colors.textMuted }]}>▼</Text>
          </View>
        </TouchableOpacity>
      </View>

      <PickerModal
        visible={showDay}
        title="Select Day"
        options={dayOptions}
        selectedValue={day}
        onSelect={(v) => applyDate(v, month, year)}
        onClose={() => setShowDay(false)}
        colors={colors}
      />
      <PickerModal
        visible={showMonth}
        title="Select Month"
        options={monthOptions}
        selectedValue={month}
        onSelect={(v) => applyDate(day, v, year)}
        onClose={() => setShowMonth(false)}
        colors={colors}
      />
      <PickerModal
        visible={showYear}
        title="Select Year"
        options={yearOptions}
        selectedValue={year}
        onSelect={(v) => applyDate(day, month, v)}
        onClose={() => setShowYear(false)}
        colors={colors}
      />
    </>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', gap: 8 },
  field: {
    borderRadius: 12,
    borderWidth: 1,
    paddingHorizontal: 12,
    paddingVertical: 10,
  },
  fieldLabel: {
    fontSize: 11,
    fontFamily: 'Poppins-Medium',
    marginBottom: 4,
    letterSpacing: 0.4,
  },
  fieldRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  fieldValue: { fontSize: 16, fontFamily: 'Poppins-SemiBold' },
  chevron: { fontSize: 10 },
  overlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.5)' },
  sheet: {
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    maxHeight: '75%',
    paddingBottom: 30,
  },
  sheetHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingVertical: 14,
    borderBottomWidth: 1,
  },
  item: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 20,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
});