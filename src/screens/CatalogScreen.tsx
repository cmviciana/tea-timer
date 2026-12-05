import { useEffect, useMemo, useState } from 'react';
import { ActivityIndicator, FlatList, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { CATEGORIES, type Category, type Tea } from '../data/types';
import { fmtShort } from '../lib/brew';
import { type FoundTea, searchOnline } from '../lib/lookup';
import { filterTeas, squash } from '../lib/search';
import type { Theme } from '../lib/theme';

interface Props {
  teas: Tea[];
  selectedId: string;
  theme: Theme;
  onPick: (id: string) => void;
  onSaveAndPick: (tea: Tea) => void;
  onRemove: (id: string) => void;
  onClose: () => void;
}

const DEBOUNCE_MS = 450;

type Online = { state: 'idle' } | { state: 'loading' } | { state: 'error' } | { state: 'done'; results: FoundTea[] };

export function CatalogScreen({ teas, selectedId, theme: t, onPick, onSaveAndPick, onRemove, onClose }: Props) {
  const [q, setQ] = useState('');
  const [cat, setCat] = useState<Category | 'all'>('all');
  const [online, setOnline] = useState<Online>({ state: 'idle' });
  const [retry, setRetry] = useState(0);
  const list = useMemo(() => filterTeas(teas, q, cat), [teas, q, cat]);
  const s = makeStyles(t);
  const cats: [Category | 'all', string][] = [['all', 'All'], ...(Object.keys(CATEGORIES) as Category[]).map((k) => [k, CATEGORIES[k].label] as [Category, string])];

  // Search the web as you type (after a short pause) for teas the catalog doesn't have.
  useEffect(() => {
    if (q.trim().length < 3) {
      setOnline({ state: 'idle' });
      return;
    }
    const ctrl = new AbortController();
    const timer = setTimeout(() => {
      setOnline({ state: 'loading' });
      searchOnline(q, ctrl.signal)
        .then((results) => setOnline({ state: 'done', results }))
        .catch(() => !ctrl.signal.aborted && setOnline({ state: 'error' }));
    }, DEBOUNCE_MS);
    return () => {
      clearTimeout(timer);
      ctrl.abort();
    };
  }, [q, retry]);

  // Hide online results that are already in the catalog under the same name.
  const known = useMemo(() => new Set(teas.map((x) => squash(x.name.replace(/\(.*\)/, '')))), [teas]);
  const fresh = online.state === 'done' ? online.results.filter((r) => !known.has(squash(r.tea.name.replace(/\(.*\)/, '')))) : [];

  const footer = (
    <View>
      {q.trim().length >= 3 ? (
        <View style={s.online}>
          <Text style={s.h2}>From the web</Text>
          {online.state === 'loading' ? (
            <View style={s.inline}>
              <ActivityIndicator color={t.red} />
              <Text style={s.muted}>Searching Wikipedia for “{q.trim()}”…</Text>
            </View>
          ) : null}
          {online.state === 'error' ? (
            <Pressable onPress={() => setRetry((n) => n + 1)} accessibilityRole="button">
              <Text style={s.muted}>Couldn't reach the internet. Tap to try again.</Text>
            </Pressable>
          ) : null}
          {online.state === 'done' && fresh.length === 0 ? <Text style={s.muted}>No other teas found online for “{q.trim()}”.</Text> : null}
          {fresh.map((f) => (
            <View key={f.tea.id} style={s.card}>
              <View style={s.inline}>
                <View style={[s.dot, { backgroundColor: f.tea.liquor, marginTop: 0 }]} />
                <Text style={s.name}>{f.tea.name}</Text>
              </View>
              <Text style={s.origin}>
                {CATEGORIES[f.tea.category].label} · {f.tea.origin}
              </Text>
              <Text style={s.summary} numberOfLines={4}>
                {f.summary}
              </Text>
              <Text style={s.muted}>Brew times will be estimated from typical {CATEGORIES[f.tea.category].label.toLowerCase()} tea settings. You can edit them.</Text>
              <Pressable onPress={() => onSaveAndPick(f.tea)} style={s.add} accessibilityRole="button">
                <Text style={s.addText}>Add to my teas and brew</Text>
              </Pressable>
            </View>
          ))}
        </View>
      ) : null}
      <Text style={s.foot}>
        {teas.length} teas. Type at least 3 letters to also search the web. Built-in values are starting points from common brewing guides.
      </Text>
    </View>
  );

  return (
    <View style={s.root}>
      <View style={s.head}>
        <Text style={s.h1}>Tea catalog</Text>
        <Pressable onPress={onClose} accessibilityRole="button" hitSlop={10}>
          <Text style={s.close}>Done</Text>
        </Pressable>
      </View>
      <TextInput value={q} onChangeText={setQ} placeholder="Search any tea, origin or region" placeholderTextColor={t.muted} style={s.search} autoCorrect={false} clearButtonMode="while-editing" returnKeyType="search" accessibilityLabel="Search teas" />
      <View>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={s.cats} keyboardShouldPersistTaps="handled">
          {cats.map(([k, label]) => (
            <Pressable key={k} onPress={() => setCat(k)} style={[s.chip, cat === k && { backgroundColor: t.ink, borderColor: t.ink }]} accessibilityRole="button" accessibilityState={{ selected: cat === k }}>
              <Text style={[s.chipText, cat === k && { color: t.bg }]}>{label}</Text>
            </Pressable>
          ))}
        </ScrollView>
      </View>
      <FlatList
        data={list}
        keyExtractor={(x) => x.id}
        keyboardShouldPersistTaps="handled"
        initialNumToRender={20}
        ListEmptyComponent={q ? <Text style={s.empty}>Nothing in the catalog matches “{q.trim()}”.</Text> : undefined}
        ListFooterComponent={footer}
        renderItem={({ item }) => (
          <Pressable onPress={() => onPick(item.id)} style={({ pressed }) => [s.row, (pressed || item.id === selectedId) && { backgroundColor: t.tray }]} accessibilityRole="button">
            <View style={[s.dot, { backgroundColor: item.liquor }]} />
            <View style={s.rowBody}>
              <Text style={s.name}>
                {item.name}
                {item.local ? <Text style={s.local}>  {item.local}</Text> : null}
              </Text>
              <Text style={s.origin}>{item.origin}</Text>
              <Text style={s.params}>
                Gongfu {item.gongfu.tempC}°C · {item.gongfu.infusionsSec.length}× from {fmtShort(item.gongfu.infusionsSec[0] ?? 0)}   Western {item.western.tempC}°C · {fmtShort(item.western.infusionsSec[0] ?? 0)}
              </Text>
              {item.source === 'web' ? (
                <View style={s.inline}>
                  <Text style={s.tag}>Added from the web · times estimated</Text>
                  <Pressable onPress={() => onRemove(item.id)} hitSlop={8} accessibilityRole="button" accessibilityLabel={`Remove ${item.name}`}>
                    <Text style={s.remove}>Remove</Text>
                  </Pressable>
                </View>
              ) : null}
            </View>
          </Pressable>
        )}
      />
    </View>
  );
}

const makeStyles = (t: Theme) =>
  StyleSheet.create({
    root: { flex: 1, backgroundColor: t.bg },
    head: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingHorizontal: 16, paddingTop: 12 },
    h1: { fontSize: 28, fontWeight: '800', color: t.ink, letterSpacing: -0.5 },
    h2: { fontSize: 20, fontWeight: '800', color: t.ink },
    close: { color: t.red, fontWeight: '700', fontSize: 17 },
    search: { marginHorizontal: 16, marginTop: 12, borderWidth: 1, borderColor: t.line, borderRadius: 10, paddingHorizontal: 12, minHeight: 44, fontSize: 16, color: t.ink },
    cats: { gap: 6, paddingHorizontal: 16, paddingVertical: 12 },
    chip: { borderWidth: 1, borderColor: t.line, borderRadius: 999, paddingHorizontal: 14, minHeight: 36, justifyContent: 'center' },
    chipText: { color: t.ink, fontWeight: '600', fontSize: 14 },
    row: { flexDirection: 'row', gap: 12, paddingHorizontal: 16, paddingVertical: 12, borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: t.line },
    dot: { width: 14, height: 14, borderRadius: 7, marginTop: 5 },
    rowBody: { flex: 1, gap: 2 },
    name: { color: t.ink, fontWeight: '700', fontSize: 16, flexShrink: 1 },
    local: { color: t.muted, fontWeight: '400' },
    origin: { color: t.muted, fontSize: 14 },
    params: { color: t.ink, fontSize: 13 },
    tag: { color: t.muted, fontSize: 13, fontStyle: 'italic' },
    remove: { color: t.red, fontSize: 13, fontWeight: '700' },
    inline: { flexDirection: 'row', alignItems: 'center', gap: 8, flexWrap: 'wrap' },
    online: { paddingHorizontal: 16, paddingTop: 20, gap: 12 },
    card: { borderWidth: 1, borderColor: t.line, borderRadius: 12, padding: 14, gap: 6, backgroundColor: t.panel },
    summary: { color: t.ink, fontSize: 14, lineHeight: 20 },
    muted: { color: t.muted, fontSize: 13, lineHeight: 18 },
    add: { backgroundColor: t.red, borderRadius: 10, minHeight: 44, alignItems: 'center', justifyContent: 'center', marginTop: 4 },
    addText: { color: t.onRed, fontWeight: '800', fontSize: 15 },
    empty: { color: t.muted, paddingHorizontal: 16, paddingTop: 16, fontSize: 14 },
    foot: { color: t.muted, padding: 16, fontSize: 13 },
  });
