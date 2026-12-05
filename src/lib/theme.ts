import { useColorScheme } from 'react-native';

const light = {
  bg: '#ffffff',
  ink: '#1b211d',
  muted: '#5a655e',
  line: '#d5ddd6',
  tray: '#dce7de',
  panel: '#ffffff',
  porcelain: '#fbfcfa',
  porcelainEdge: '#e2e8e2',
  red: '#c2371c',
  onRed: '#ffffff',
};
const dark: typeof light = {
  bg: '#111412',
  ink: '#e9eee9',
  muted: '#a3aea6',
  line: '#2e3832',
  tray: '#1a2620',
  panel: '#141c18',
  porcelain: '#e4e9e4',
  porcelainEdge: '#b9c2bb',
  red: '#ff6a4d',
  onRed: '#1b0a05',
};
export type Theme = typeof light;
export function useTheme(): Theme {
  return useColorScheme() === 'dark' ? dark : light;
}
