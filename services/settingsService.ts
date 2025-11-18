import AsyncStorage from '@react-native-async-storage/async-storage';

export interface Settings {
  refreshInterval: number;
  theme: 'light' | 'dark';
  defaultZoom: number;
  saveLastRoute: boolean;
  autoFocusNext2km: boolean;
}

const DEFAULT_SETTINGS: Settings = {
  refreshInterval: 30,
  theme: 'dark',
  defaultZoom: 15,
  saveLastRoute: true,
  autoFocusNext2km: true,
};

const SETTINGS_KEY = 'tpds_settings';

export async function getSettings(): Promise<Settings> {
  try {
    const stored = await AsyncStorage.getItem(SETTINGS_KEY);
    if (stored) {
      return { ...DEFAULT_SETTINGS, ...JSON.parse(stored) };
    }
  } catch (error) {
    console.error('Error loading settings:', error);
  }
  return DEFAULT_SETTINGS;
}

export async function saveSettings(settings: Settings): Promise<void> {
  try {
    await AsyncStorage.setItem(SETTINGS_KEY, JSON.stringify(settings));
  } catch (error) {
    console.error('Error saving settings:', error);
  }
}
