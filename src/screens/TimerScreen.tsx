import { useEffect, useState } from 'react';
import { Linking, Platform, Pressable, ScrollView, StyleSheet, Text, TextInput, useWindowDimensions, View } from 'react-native';
import { Cup } from '../components/Cup';
import { CATEGORIES, type Method, type Tea } from '../data/types';
import { fmtClock, fmtShort, leafGrams, parseTimes, type Step, toF } from '../lib/brew';
import { hasExactAlarms, requestExactAlarms } from '../lib/alarm';
import type { Theme } from '../lib/theme';
import { stepLabel, useBrewTimer } from '../lib/useBrewTimer';

interface Props {
  tea: Tea;
  method: Method;
  steps: Step[];
  vesselMl: number;
  hasCustomTimes: boolean;
  notificationsOk: boolean;
  theme: Theme;
  onMethod: (m: Method) => void;
  onVessel: (ml: number) => void;
  onTimes: (t: number[] | null) => void;
  onOpenCatalog: () => void;
}

export function TimerScreen(p: Props) {
  const { tea, method, steps, theme: t } = p;
  const params = tea[method];
  const resetKey = `${tea.id}.${method}.${steps.map((s) => s.sec).join(',')}`;
  const timer = useBrewTimer(steps, tea.name, resetKey);
  const { width } = useWindowDimensions();
  const cupSize = Math.min(width - 32, 360);
  const step = steps[timer.idx];
  const [vesselText, setVesselText] = useState(String(p.vesselMl));
  const [timesText, setTimesText] = useState('');
  const [exact, setExact] = useState(hasExactAlarms());

  useEffect(() => setVesselText(String(p.vesselMl)), [p.vesselMl, method]);
  useEffect(() => setTimesText(steps.filter((s) => !s.rinse).map((s) => fmtShort(s.sec)).join(', ')), [steps]);
  useEffect(() => setExact(hasExactAlarms()), [p.notificationsOk]);

  const ml = Number(vesselText) || p.vesselMl;
  const started = timer.running || timer.rem < timer.dur;
  const goLabel = timer.running ? 'Pause' : timer.rem === 0 ? 'Again' : started ? 'Resume' : 'Start';
  const cat = CATEGORIES[tea.category];
  const s = makeStyles(t);

  return (
    <ScrollView contentContainerStyle={s.body} keyboardShouldPersistTaps="handled">
      <View style={s.tray}>
        <Pressable onPress={p.onOpenCatalog} accessibilityRole="button" accessibilityHint="Opens the tea catalog" style={s.teaHead}>
          <Text style={s.h1}>{tea.name}</Text>
          {tea.local ? <Text style={s.local}>{tea.local}</Text> : null}
          <View style={s.metaRow}>
            <View style={[s.dot, { backgroundColor: tea.liquor }]} />
            <Text style={s.meta}>
              {cat.label} · {tea.origin}
            </Text>
          </View>
          <Text style={s.change}>Change tea</Text>
        </Pressable>

        <View style={s.seg} accessibilityRole="tablist">
          {(['gongfu', 'western'] as Method[]).map((m) => (
            <Pressable
              key={m}
              onPress={() => p.onMethod(m)}
              accessibilityRole="tab"
              accessibilityState={{ selected: method === m }}
              style={[s.segBtn, method === m && { backgroundColor: t.ink }]}
            >
              <Text style={[s.segText, method === m && { color: t.bg }]}>{m === 'gongfu' ? 'Gongfu · small pot' : 'Western · big pot'}</Text>
            </Pressable>
          ))}
        </View>

        <View style={s.cupWrap}>
          <Cup
            size={cupSize}
            liquor={tea.liquor}
            progress={timer.dur ? 1 - timer.rem / timer.dur : 0}
            started={started}
            clock={fmtClock(timer.rem)}
            label={timer.rem === 0 ? 'Pour now' : step ? stepLabel(step, timer.infusions) : ''}
            theme={t}
          />
        </View>

        <View style={s.controls}>
          <Pressable onPress={timer.toggle} style={({ pressed }) => [s.go, pressed && { opacity: 0.85 }]} accessibilityRole="button">
            <Text style={s.goText}>{goLabel}</Text>
          </Pressable>
          <Btn label="−5s" onPress={() => timer.bump(-5)} s={s} a11y="Five seconds less" />
          <Btn label="+5s" onPress={() => timer.bump(5)} s={s} a11y="Five seconds more" />
          <Btn label="Next" onPress={() => timer.goTo(timer.idx + 1)} s={s} />
          <Btn label="Restart" onPress={() => timer.goTo(0)} s={s} a11y="Restart session" />
        </View>
      </View>

      <View style={s.section}>
        <View style={s.facts}>
          <View style={s.fact}>
            <Text style={s.factBig}>{params.tempC}°C</Text>
            <Text style={s.factSmall}>{toF(params.tempC)}°F water</Text>
          </View>
          <View style={s.fact}>
            <View style={s.inline}>
              <TextInput
                value={vesselText}
                onChangeText={(v) => {
                  setVesselText(v.replace(/[^0-9]/g, ''));
                  const n = Number(v);
                  if (n >= 10 && n <= 5000) p.onVessel(n);
                }}
                keyboardType="number-pad"
                style={s.vessel}
                accessibilityLabel="Vessel size in millilitres"
                maxLength={4}
              />
              <Text style={s.factBig}> ml</Text>
            </View>
            <Text style={s.factSmall}>Vessel</Text>
          </View>
          <View style={s.fact}>
            <Text style={s.factBig}>{leafGrams(ml, params.gramsPer100ml)} g</Text>
            <Text style={s.factSmall}>Leaf, {params.gramsPer100ml} g/100 ml</Text>
          </View>
        </View>

        <View style={s.chips}>
          {steps.map((st, i) => {
            const on = i === timer.idx;
            const done = i < timer.idx;
            return (
              <Pressable key={i} onPress={() => timer.goTo(i)} style={[s.chip, on && s.chipOn]} accessibilityRole="button" accessibilityState={{ selected: on }}>
                <Text style={[s.chipText, on && { color: t.onRed }, done && s.chipDone]}>
                  {st.rinse ? 'Rinse' : `#${st.n}`} {fmtShort(on ? timer.dur : st.sec)}
                </Text>
              </Pressable>
            );
          })}
        </View>

        <Text style={s.note}>
          {tea.note}
          {params.rinseSec ? ` Rinse ${params.rinseSec}s and discard before the first infusion.` : ''}
        </Text>
        {tea.sourceUrl ? (
          <Pressable onPress={() => Linking.openURL(tea.sourceUrl!).catch(() => {})} accessibilityRole="link">
            <Text style={s.link}>Read more on Wikipedia</Text>
          </Pressable>
        ) : null}

        <Text style={s.label}>Your infusion times (seconds or m:ss)</Text>
        <TextInput
          value={timesText}
          onChangeText={setTimesText}
          onEndEditing={() => {
            const v = parseTimes(timesText);
            p.onTimes(v.length ? v : null);
          }}
          style={s.input}
          autoCorrect={false}
          returnKeyType="done"
          accessibilityLabel="Custom infusion times"
        />
        {p.hasCustomTimes ? (
          <Pressable onPress={() => p.onTimes(null)} accessibilityRole="button">
            <Text style={s.link}>Back to default times</Text>
          </Pressable>
        ) : null}

        {!p.notificationsOk && Platform.OS !== 'web' ? (
          <Text style={s.warn}>Notifications are off, so the alarm can't ring while your phone is locked. Turn them on in Settings.</Text>
        ) : null}
        {p.notificationsOk && !exact ? (
          <Pressable onPress={async () => setExact(await requestExactAlarms())} accessibilityRole="button">
            <Text style={s.warn}>Android may delay the alarm while the phone sleeps. Tap to allow exact alarms.</Text>
          </Pressable>
        ) : null}
        <Text style={s.small}>Times and temperatures are starting points from common brewing guides. Taste and adjust.</Text>
      </View>
    </ScrollView>
  );
}

function Btn({ label, onPress, s, a11y }: { label: string; onPress: () => void; s: ReturnType<typeof makeStyles>; a11y?: string }) {
  return (
    <Pressable onPress={onPress} style={({ pressed }) => [s.btn, pressed && { opacity: 0.7 }]} accessibilityRole="button" accessibilityLabel={a11y ?? label}>
      <Text style={s.btnText}>{label}</Text>
    </Pressable>
  );
}

const makeStyles = (t: Theme) =>
  StyleSheet.create({
    body: { paddingBottom: 48, backgroundColor: t.bg },
    tray: { backgroundColor: t.tray, paddingHorizontal: 16, paddingTop: 12, paddingBottom: 20, gap: 14 },
    teaHead: { gap: 2 },
    h1: { fontSize: 28, lineHeight: 32, fontWeight: '800', color: t.ink, letterSpacing: -0.5 },
    local: { fontSize: 18, color: t.muted },
    metaRow: { flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: 2 },
    dot: { width: 12, height: 12, borderRadius: 6 },
    meta: { color: t.muted, fontSize: 14, flexShrink: 1 },
    change: { color: t.red, fontWeight: '700', fontSize: 15, marginTop: 4 },
    seg: { flexDirection: 'row', borderWidth: 1, borderColor: t.line, borderRadius: 10, padding: 3, gap: 3, backgroundColor: t.panel },
    segBtn: { flex: 1, minHeight: 40, borderRadius: 7, alignItems: 'center', justifyContent: 'center' },
    segText: { fontWeight: '700', fontSize: 15, color: t.ink },
    cupWrap: { alignItems: 'center' },
    controls: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, justifyContent: 'center' },
    go: { backgroundColor: t.red, minHeight: 48, minWidth: 140, borderRadius: 12, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 18 },
    goText: { color: t.onRed, fontWeight: '800', fontSize: 18 },
    btn: { minHeight: 48, borderRadius: 12, borderWidth: 1, borderColor: t.line, backgroundColor: t.panel, paddingHorizontal: 14, alignItems: 'center', justifyContent: 'center' },
    btnText: { color: t.ink, fontWeight: '700', fontSize: 15 },
    section: { paddingHorizontal: 16, paddingTop: 20, gap: 14 },
    facts: { flexDirection: 'row', gap: 10 },
    fact: { flex: 1, borderTopWidth: 2, borderTopColor: t.ink, paddingTop: 6 },
    factBig: { fontSize: 20, fontWeight: '800', color: t.ink },
    factSmall: { fontSize: 13, color: t.muted },
    inline: { flexDirection: 'row', alignItems: 'center' },
    vessel: { fontSize: 20, fontWeight: '800', color: t.ink, borderWidth: 1, borderColor: t.line, borderRadius: 8, paddingHorizontal: 6, paddingVertical: 2, minWidth: 64 },
    chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
    chip: { borderWidth: 1, borderColor: t.line, borderRadius: 999, paddingHorizontal: 12, minHeight: 36, justifyContent: 'center', backgroundColor: t.bg },
    chipOn: { backgroundColor: t.red, borderColor: t.red },
    chipText: { color: t.ink, fontWeight: '600', fontSize: 14 },
    chipDone: { color: t.muted, textDecorationLine: 'line-through' },
    note: { color: t.muted, fontSize: 15, lineHeight: 22 },
    label: { color: t.muted, fontSize: 14, marginTop: 4 },
    input: { borderWidth: 1, borderColor: t.line, borderRadius: 8, padding: 10, fontSize: 16, color: t.ink },
    link: { color: t.red, fontWeight: '700', fontSize: 14, paddingVertical: 6 },
    warn: { color: t.red, fontSize: 14, lineHeight: 20 },
    small: { color: t.muted, fontSize: 13, marginTop: 8 },
  });
