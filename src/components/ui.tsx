import { Ionicons } from '@expo/vector-icons';
import { useFocusEffect } from 'expo-router';
import { createContext, type ReactNode, type Ref, useCallback, useContext, useEffect, useRef, useState } from 'react';
import {
  type HostInstance,
  KeyboardAvoidingView,
  Pressable,
  ScrollView,
  type ScrollViewInstance,
  StyleSheet,
  Text,
  TextInput,
  type TextInputInstance,
  type TextInputProps,
  View,
  type ViewStyle,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { parseNumber } from '@/lib/store';
import { useTheme } from '@/lib/theme';

type IconName = keyof typeof Ionicons.glyphMap;

type Reveal = (view: HostInstance | null) => void;

const RevealContext = createContext<Reveal>(() => {});

/**
 * Scrolls the surrounding `Screen` so a view sits at the top of it, and keeps it there while the
 * keyboard opens. Pass null to let go of it again.
 */
export const useReveal = () => useContext(RevealContext);

/** Scrolling page body that keeps fields above the keyboard and content clear of the system bar. */
export function Screen({
  children,
  keyboardOffset = 90,
}: {
  children: ReactNode;
  /** Height of whatever sits above the page, such as the navigation header. */
  keyboardOffset?: number;
}) {
  const insets = useSafeAreaInsets();
  const scroller = useRef<ScrollViewInstance>(null);
  const content = useRef<HostInstance>(null);
  const revealed = useRef<HostInstance | null>(null);

  const scrollToRevealed = useCallback(() => {
    if (!revealed.current || !content.current) return;
    revealed.current.measureLayout(content.current, (_x, y) => {
      scroller.current?.scrollTo({ y, animated: true });
    });
  }, []);
  const reveal = useCallback<Reveal>(
    (view) => {
      revealed.current = view;
      scrollToRevealed();
    },
    [scrollToRevealed],
  );

  return (
    // Both platforms need the padding: Android no longer resizes the window for the keyboard.
    <KeyboardAvoidingView
      style={styles.flex}
      behavior="padding"
      keyboardVerticalOffset={keyboardOffset}>
      <ScrollView
        ref={scroller}
        // The keyboard makes the page shorter, and only then is there room to scroll all the way.
        onLayout={scrollToRevealed}
        onScrollBeginDrag={() => {
          revealed.current = null;
        }}
        contentContainerStyle={[styles.screen, { paddingBottom: 32 + insets.bottom }]}
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="on-drag">
        <View ref={content} collapsable={false}>
          <RevealContext value={reveal}>{children}</RevealContext>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

/** Title above a group of rows. */
export function Heading({ title, right }: { title: string; right?: ReactNode }) {
  const t = useTheme();
  return (
    <View style={styles.heading}>
      <Text accessibilityRole="header" style={[styles.title, styles.flex, { color: t.text }]}>
        {title}
      </Text>
      {right}
    </View>
  );
}

/** A block of content closed off by a divider. */
export function Section({ title, right, children }: { title?: string; right?: ReactNode; children: ReactNode }) {
  const t = useTheme();
  return (
    <View style={[styles.section, { borderColor: t.border }]}>
      {title ? (
        <View style={styles.sectionHeader}>
          <Text accessibilityRole="header" style={[styles.title, styles.flex, { color: t.text }]}>
            {title}
          </Text>
          {right}
        </View>
      ) : null}
      {children}
    </View>
  );
}

/** A tappable row with a divider under it. */
export function Row({
  title,
  icon,
  value,
  chevron = 'chevron-forward',
  expanded,
  divider = true,
  onPress,
}: {
  title: string;
  icon?: IconName;
  value?: string;
  chevron?: IconName;
  expanded?: boolean;
  divider?: boolean;
  onPress: () => void;
}) {
  const t = useTheme();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={value ? `${title}, ${value}` : title}
      accessibilityState={{ expanded }}
      onPress={onPress}
      style={({ pressed }) => [
        styles.row,
        divider && { borderBottomWidth: StyleSheet.hairlineWidth, borderColor: t.border },
        { opacity: pressed ? 0.6 : 1 },
      ]}>
      {icon ? <Ionicons name={icon} size={22} color={t.text} /> : null}
      <Text style={[styles.rowTitle, { color: t.text }]}>{title}</Text>
      {value ? (
        <Text style={[styles.rowValue, { color: t.textSecondary }]} numberOfLines={1}>
          {value}
        </Text>
      ) : null}
      <Ionicons name={chevron} size={18} color={t.textSecondary} />
    </Pressable>
  );
}

/** A row that folds its content out underneath. */
export function Disclosure({
  title,
  icon,
  value,
  defaultOpen = false,
  children,
}: {
  title: string;
  icon?: IconName;
  value?: string;
  defaultOpen?: boolean;
  children: ReactNode;
}) {
  const t = useTheme();
  const [open, setOpen] = useState(defaultOpen);
  return (
    <View style={{ borderBottomWidth: StyleSheet.hairlineWidth, borderColor: t.border }}>
      <Row
        title={title}
        icon={icon}
        value={value}
        chevron={open ? 'chevron-up' : 'chevron-down'}
        expanded={open}
        divider={false}
        onPress={() => setOpen((v) => !v)}
      />
      {open ? <View style={styles.disclosed}>{children}</View> : null}
    </View>
  );
}

/** Two or more options of which one is always selected. */
export function Segmented<T extends string>({
  options,
  value,
  onChange,
}: {
  options: { value: T; label: string }[];
  value: T | null;
  onChange: (value: T) => void;
}) {
  const t = useTheme();
  return (
    <View
      accessibilityRole="radiogroup"
      style={[styles.segmented, { backgroundColor: t.field }]}>
      {options.map((o) => {
        const selected = o.value === value;
        return (
          <Pressable
            key={o.value}
            accessibilityRole="radio"
            accessibilityState={{ checked: selected }}
            onPress={() => onChange(o.value)}
            style={({ pressed }) => [
              styles.segment,
              selected && { backgroundColor: t.primary },
              { opacity: pressed ? 0.7 : 1 },
            ]}>
            <Text style={[styles.segmentLabel, { color: selected ? t.onPrimary : t.text }]}>{o.label}</Text>
          </Pressable>
        );
      })}
    </View>
  );
}

export function Muted({ children, style }: { children: ReactNode; style?: object }) {
  const t = useTheme();
  return <Text style={[styles.muted, { color: t.textSecondary }, style]}>{children}</Text>;
}

export function Field(props: TextInputProps & { flex?: number; ref?: Ref<TextInputInstance> }) {
  const t = useTheme();
  const { flex, style, ...rest } = props;
  return (
    <TextInput
      placeholderTextColor={t.textSecondary}
      {...rest}
      style={[styles.field, { backgroundColor: t.field, color: t.text, flex, minWidth: 0 }, style]}
    />
  );
}

/** A short numeric field with its name underneath, for rows of small amounts. */
export function StackedField({
  label,
  ...props
}: TextInputProps & {
  label: string;
}) {
  return (
    <View style={styles.stacked}>
      <Field
        placeholder="–"
        keyboardType="decimal-pad"
        returnKeyType="done"
        accessibilityLabel={label}
        {...props}
        style={styles.centered}
      />
      <Muted style={styles.centered}>{label}</Muted>
    </View>
  );
}

export function Button({
  label,
  icon,
  variant = 'primary',
  disabled,
  onPress,
}: {
  label: string;
  icon?: IconName;
  variant?: 'primary' | 'secondary';
  disabled?: boolean;
  onPress: () => void;
}) {
  const t = useTheme();
  const filled = variant === 'primary' && !disabled;
  const color = filled ? t.onPrimary : disabled ? t.textSecondary : t.text;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ disabled }}
      disabled={disabled}
      onPress={onPress}
      style={({ pressed }) => [
        styles.button,
        { backgroundColor: filled ? t.primary : t.field, opacity: pressed ? 0.7 : 1 },
      ]}>
      {icon ? <Ionicons name={icon} size={20} color={color} /> : null}
      <Text style={[styles.buttonLabel, { color }]}>{label}</Text>
    </Pressable>
  );
}

/** A button without a background, for secondary and destructive actions. */
export function TextButton({
  label,
  icon,
  tone = 'normal',
  center,
  onPress,
}: {
  label: string;
  icon?: IconName;
  tone?: 'normal' | 'muted' | 'bad';
  center?: boolean;
  onPress: () => void;
}) {
  const t = useTheme();
  const color = tone === 'bad' ? t.bad : tone === 'muted' ? t.textSecondary : t.primary;
  return (
    <Pressable
      accessibilityRole="button"
      onPress={onPress}
      hitSlop={10}
      style={({ pressed }) => [
        styles.textButton,
        { alignSelf: center ? 'center' : 'flex-start', opacity: pressed ? 0.6 : 1 },
      ]}>
      {icon ? <Ionicons name={icon} size={18} color={color} /> : null}
      <Text style={[styles.textButtonLabel, { color }]}>{label}</Text>
    </Pressable>
  );
}

export function Chip({
  label,
  selected,
  onPress,
}: {
  label: string;
  selected?: boolean;
  onPress: () => void;
}) {
  const t = useTheme();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ selected }}
      onPress={onPress}
      hitSlop={4}
      style={({ pressed }) => [
        styles.chip,
        { backgroundColor: selected ? t.primary : t.field, opacity: pressed ? 0.6 : 1 },
      ]}>
      <Text style={[styles.chipLabel, { color: selected ? t.onPrimary : t.text }]}>{label}</Text>
    </Pressable>
  );
}

/** A label on the left with its value or input on the right. */
export function LabelRow({ label, children }: { label: string; children: ReactNode }) {
  const t = useTheme();
  return (
    <View style={styles.labelRow}>
      <Text style={[styles.label, { color: t.text }]}>{label}</Text>
      {children}
    </View>
  );
}

/**
 * Labelled number with a unit that saves on every valid keystroke; empty clears the value.
 * When the screen comes back into view it picks up changes made elsewhere in the app.
 */
export function NumberField({
  label,
  value,
  unit,
  decimal,
  placeholder = '–',
  accessibilityLabel,
  onChange,
}: {
  label: string;
  value: number | null;
  unit?: string;
  decimal?: boolean;
  placeholder?: string;
  accessibilityLabel?: string;
  onChange: (value: number | null) => void;
}) {
  const t = useTheme();
  const [text, setText] = useState(value === null ? '' : String(value));

  // The latest stored value, read only when the screen regains focus so typing "70." is not
  // overwritten by the parsed 70 on each keystroke.
  const latest = useRef(value);
  useEffect(() => {
    latest.current = value;
  }, [value]);
  useFocusEffect(
    useCallback(() => {
      setText(latest.current === null ? '' : String(latest.current));
    }, []),
  );

  return (
    <LabelRow label={label}>
      <Field
        value={text}
        placeholder={placeholder}
        keyboardType={decimal ? 'decimal-pad' : 'number-pad'}
        returnKeyType="done"
        accessibilityLabel={accessibilityLabel ?? (unit ? `${label}, ${unit}` : label)}
        style={styles.numberInput}
        onChangeText={(next) => {
          setText(next);
          onChange(parseNumber(next));
        }}
      />
      {unit ? <Text style={[styles.unit, { color: t.textSecondary }]}>{unit}</Text> : null}
    </LabelRow>
  );
}

/** A labelled checkbox row. */
export function Toggle({
  label,
  value,
  onChange,
}: {
  label: string;
  value: boolean;
  onChange: (value: boolean) => void;
}) {
  const t = useTheme();
  return (
    <Pressable
      accessibilityRole="checkbox"
      accessibilityState={{ checked: value }}
      onPress={() => onChange(!value)}
      hitSlop={10}
      style={({ pressed }) => [styles.toggle, { opacity: pressed ? 0.6 : 1 }]}>
      <Ionicons
        name={value ? 'checkbox' : 'square-outline'}
        size={24}
        color={value ? t.primary : t.textSecondary}
      />
      <Text style={[styles.toggleLabel, { color: t.text }]}>{label}</Text>
    </Pressable>
  );
}

/** One logged item (a food or a workout) with a remove button. */
export function Entry({
  label,
  detail,
  value,
  onRemove,
}: {
  label: string;
  detail?: string;
  value: string;
  onRemove: () => void;
}) {
  const t = useTheme();
  return (
    <View style={styles.entry}>
      <View style={styles.flex}>
        <Text style={[styles.entryLabel, { color: t.text }]} numberOfLines={1}>
          {label}
        </Text>
        {detail ? <Muted>{detail}</Muted> : null}
      </View>
      <Text style={[styles.entryValue, { color: t.text }]}>{value}</Text>
      <Pressable
        onPress={onRemove}
        hitSlop={12}
        accessibilityRole="button"
        accessibilityLabel={`Remove ${label}`}>
        <Ionicons name="close" size={20} color={t.textSecondary} />
      </Pressable>
    </View>
  );
}

/** The main number of a page: an amount, what it is out of, and a short status beside it. */
export function BigStat({
  value,
  unit,
  status,
  bad,
}: {
  value: string;
  unit: string;
  status?: string;
  bad?: boolean;
}) {
  const t = useTheme();
  return (
    <View style={styles.stat}>
      <Text style={[styles.big, { color: bad ? t.bad : t.text }]}>
        {value}
        <Text style={[styles.bigUnit, { color: t.textSecondary }]}> {unit}</Text>
      </Text>
      {status ? (
        <Text style={[styles.status, { color: bad ? t.bad : t.textSecondary }]}>{status}</Text>
      ) : null}
    </View>
  );
}

export function ProgressBar({ fraction, over }: { fraction: number; over?: boolean }) {
  const t = useTheme();
  const width: ViewStyle['width'] = `${Math.max(0, Math.min(1, fraction)) * 100}%`;
  return (
    <View style={[styles.track, { backgroundColor: t.field }]}>
      <View style={[styles.fill, { backgroundColor: over ? t.bad : t.accent, width }]} />
    </View>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  screen: { paddingHorizontal: 20 },
  heading: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingTop: 24, paddingBottom: 4 },
  section: { paddingVertical: 20, gap: 12, borderBottomWidth: StyleSheet.hairlineWidth },
  sectionHeader: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  title: { fontSize: 18, fontWeight: '700' },
  row: { flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 56 },
  rowTitle: { flex: 1, fontSize: 16, fontWeight: '500' },
  rowValue: { fontSize: 15, flexShrink: 1, fontVariant: ['tabular-nums'] },
  disclosed: { gap: 12, paddingTop: 4, paddingBottom: 20 },
  segmented: { flexDirection: 'row', borderRadius: 12, padding: 4 },
  segment: { flex: 1, minHeight: 44, borderRadius: 9, alignItems: 'center', justifyContent: 'center' },
  segmentLabel: { fontSize: 16, fontWeight: '600' },
  muted: { fontSize: 14, lineHeight: 19 },
  field: { borderRadius: 10, paddingHorizontal: 12, height: 48, fontSize: 17 },
  stacked: { flex: 1, gap: 4 },
  centered: { textAlign: 'center' },
  button: {
    flexDirection: 'row',
    gap: 8,
    borderRadius: 10,
    minHeight: 48,
    paddingHorizontal: 18,
    alignItems: 'center',
    justifyContent: 'center',
  },
  buttonLabel: { fontSize: 16, fontWeight: '600' },
  textButton: { flexDirection: 'row', alignItems: 'center', gap: 4, paddingVertical: 6 },
  textButtonLabel: { fontSize: 15, fontWeight: '600' },
  chip: { borderRadius: 10, paddingHorizontal: 14, minHeight: 40, justifyContent: 'center' },
  chipLabel: { fontSize: 15, fontWeight: '500' },
  labelRow: { flexDirection: 'row', alignItems: 'center', gap: 10, minHeight: 48 },
  label: { flex: 1, fontSize: 16 },
  numberInput: { width: 104, textAlign: 'right' },
  unit: { fontSize: 15, width: 38 },
  toggle: { flexDirection: 'row', alignItems: 'center', gap: 8, alignSelf: 'flex-start' },
  toggleLabel: { fontSize: 15, flexShrink: 1 },
  entry: { flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 40 },
  entryLabel: { fontSize: 16 },
  entryValue: { fontSize: 15, fontVariant: ['tabular-nums'] },
  stat: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'baseline', justifyContent: 'space-between', gap: 4 },
  big: { fontSize: 36, fontWeight: '700', fontVariant: ['tabular-nums'] },
  bigUnit: { fontSize: 16, fontWeight: '400' },
  status: { fontSize: 15, fontWeight: '500', fontVariant: ['tabular-nums'] },
  track: { height: 8, borderRadius: 4, overflow: 'hidden' },
  fill: { height: '100%', borderRadius: 4 },
});
