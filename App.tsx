import { useEffect, useMemo, useState } from 'react';
import { BackHandler, StyleSheet, View } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';
import { CATALOG } from './src/data/catalog';
import type { Method } from './src/data/types';
import { buildSteps } from './src/lib/brew';
import { setupAlarms } from './src/lib/alarm';
import { DEFAULT_PREFS, loadPrefs, savePrefs, type Prefs } from './src/lib/storage';
import { useTheme } from './src/lib/theme';
import { CatalogScreen } from './src/screens/CatalogScreen';
import { TimerScreen } from './src/screens/TimerScreen';

export default function App() {
  const theme = useTheme();
  const [prefs, setPrefs] = useState<Prefs>(DEFAULT_PREFS);
  const [loaded, setLoaded] = useState(false);
  const [catalog, setCatalog] = useState(false);
  const [notificationsOk, setNotificationsOk] = useState(true);

  useEffect(() => {
    loadPrefs().then((p) => {
      setPrefs(p);
      setLoaded(true);
    });
    setupAlarms()
      .then(setNotificationsOk)
      .catch(() => setNotificationsOk(false));
  }, []);

  useEffect(() => {
    if (loaded) void savePrefs(prefs);
  }, [prefs, loaded]);

  useEffect(() => {
    if (!catalog) return;
    const sub = BackHandler.addEventListener('hardwareBackPress', () => {
      setCatalog(false);
      return true;
    });
    return () => sub.remove();
  }, [catalog]);

  const allTeas = useMemo(() => [...CATALOG, ...prefs.savedTeas], [prefs.savedTeas]);
  const tea = allTeas.find((t) => t.id === prefs.teaId) ?? CATALOG[0]!;
  const key = `${tea.id}.${prefs.method}`;
  const custom = prefs.customTimes[key];
  const steps = useMemo(() => buildSteps(tea[prefs.method], custom), [tea, prefs.method, custom]);

  const update = (patch: Partial<Prefs>) => setPrefs((p) => ({ ...p, ...patch }));

  return (
    <SafeAreaProvider>
      <SafeAreaView style={[styles.root, { backgroundColor: catalog ? theme.bg : theme.tray }]} edges={['top', 'left', 'right']}>
        <StatusBar style="auto" />
        {catalog ? (
          <CatalogScreen
            teas={allTeas}
            selectedId={tea.id}
            theme={theme}
            onClose={() => setCatalog(false)}
            onPick={(id) => {
              update({ teaId: id });
              setCatalog(false);
            }}
            onSaveAndPick={(t) => {
              setPrefs((p) => ({ ...p, teaId: t.id, savedTeas: [...p.savedTeas.filter((x) => x.id !== t.id), t] }));
              setCatalog(false);
            }}
            onRemove={(id) => setPrefs((p) => ({ ...p, savedTeas: p.savedTeas.filter((x) => x.id !== id), teaId: p.teaId === id ? DEFAULT_PREFS.teaId : p.teaId }))}
          />
        ) : (
          <View style={[styles.root, { backgroundColor: theme.bg }]}>
            <TimerScreen
              tea={tea}
              method={prefs.method}
              steps={steps}
              vesselMl={prefs.vesselMl[prefs.method]}
              hasCustomTimes={!!custom}
              notificationsOk={notificationsOk}
              theme={theme}
              onMethod={(m: Method) => update({ method: m })}
              onVessel={(ml) => setPrefs((p) => ({ ...p, vesselMl: { ...p.vesselMl, [p.method]: ml } }))}
              onTimes={(times) =>
                setPrefs((p) => {
                  const next = { ...p.customTimes };
                  if (times) next[key] = times;
                  else delete next[key];
                  return { ...p, customTimes: next };
                })
              }
              onOpenCatalog={() => setCatalog(true)}
            />
          </View>
        )}
      </SafeAreaView>
    </SafeAreaProvider>
  );
}

const styles = StyleSheet.create({ root: { flex: 1 } });
