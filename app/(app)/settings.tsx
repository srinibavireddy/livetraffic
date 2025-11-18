import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Switch,
  ScrollView,
  Dimensions,
} from 'react-native';
import { useRouter } from 'expo-router';
import { LinearGradient } from 'expo-linear-gradient';
import { ArrowLeft, Clock, Moon, Sun, Maximize, RotateCcw, LogOut } from 'lucide-react-native';
import { getSettings, saveSettings, Settings as SettingsType } from '../../services/settingsService';
import { supabase } from '../../lib/supabase';

const { width } = Dimensions.get('window');
const isLargeScreen = width > 768;

export default function SettingsScreen() {
  const router = useRouter();
  const [settings, setSettings] = useState<SettingsType>({
    refreshInterval: 30,
    theme: 'dark',
    defaultZoom: 15,
    saveLastRoute: true,
    autoFocusNext2km: true,
  });

  useEffect(() => {
    loadSettings();
  }, []);

  const loadSettings = async () => {
    const savedSettings = await getSettings();
    setSettings(savedSettings);
  };

  const handleSave = async () => {
    await saveSettings(settings);
    router.back();
  };

  const handleSignOut = async () => {
    await supabase.auth.signOut();
    router.replace('/(auth)/sign-in');
  };

  const refreshOptions = [10, 30, 60];

  return (
    <LinearGradient
      colors={['#1a1a2e', '#16213e', '#0f3460']}
      style={styles.container}
    >
      <View style={styles.header}>
        <TouchableOpacity style={styles.backButton} onPress={handleSave}>
          <ArrowLeft color="#fff" size={isLargeScreen ? 32 : 24} />
        </TouchableOpacity>
        <Text style={styles.title}>Settings</Text>
        <View style={{ width: isLargeScreen ? 48 : 40 }} />
      </View>

      <ScrollView style={styles.content} showsVerticalScrollIndicator={false}>
        <View style={styles.section}>
          <View style={styles.sectionHeader}>
            <Clock color="#4fc3f7" size={isLargeScreen ? 28 : 24} />
            <Text style={styles.sectionTitle}>Refresh Interval</Text>
          </View>
          <View style={styles.optionsContainer}>
            {refreshOptions.map((option) => (
              <TouchableOpacity
                key={option}
                style={[
                  styles.optionButton,
                  settings.refreshInterval === option && styles.optionButtonActive,
                ]}
                onPress={() => setSettings({ ...settings, refreshInterval: option })}
              >
                <Text
                  style={[
                    styles.optionText,
                    settings.refreshInterval === option && styles.optionTextActive,
                  ]}
                >
                  {option}s
                </Text>
              </TouchableOpacity>
            ))}
          </View>
        </View>

        <View style={styles.section}>
          <View style={styles.sectionHeader}>
            {settings.theme === 'dark' ? (
              <Moon color="#4fc3f7" size={isLargeScreen ? 28 : 24} />
            ) : (
              <Sun color="#4fc3f7" size={isLargeScreen ? 28 : 24} />
            )}
            <Text style={styles.sectionTitle}>Theme</Text>
          </View>
          <View style={styles.settingRow}>
            <Text style={styles.settingLabel}>Dark Mode</Text>
            <Switch
              value={settings.theme === 'dark'}
              onValueChange={(value) =>
                setSettings({ ...settings, theme: value ? 'dark' : 'light' })
              }
              trackColor={{ false: '#767577', true: '#4fc3f7' }}
              thumbColor={settings.theme === 'dark' ? '#fff' : '#f4f3f4'}
            />
          </View>
        </View>

        <View style={styles.section}>
          <View style={styles.sectionHeader}>
            <Maximize color="#4fc3f7" size={isLargeScreen ? 28 : 24} />
            <Text style={styles.sectionTitle}>Default Zoom Level</Text>
          </View>
          <View style={styles.sliderContainer}>
            <Text style={styles.sliderLabel}>Zoom: {settings.defaultZoom}</Text>
            <View style={styles.sliderButtons}>
              <TouchableOpacity
                style={styles.sliderButton}
                onPress={() =>
                  setSettings({
                    ...settings,
                    defaultZoom: Math.max(10, settings.defaultZoom - 1),
                  })
                }
              >
                <Text style={styles.sliderButtonText}>-</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={styles.sliderButton}
                onPress={() =>
                  setSettings({
                    ...settings,
                    defaultZoom: Math.min(20, settings.defaultZoom + 1),
                  })
                }
              >
                <Text style={styles.sliderButtonText}>+</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>

        <View style={styles.section}>
          <View style={styles.sectionHeader}>
            <RotateCcw color="#4fc3f7" size={isLargeScreen ? 28 : 24} />
            <Text style={styles.sectionTitle}>Preferences</Text>
          </View>
          <View style={styles.settingRow}>
            <Text style={styles.settingLabel}>Save Last Route</Text>
            <Switch
              value={settings.saveLastRoute}
              onValueChange={(value) =>
                setSettings({ ...settings, saveLastRoute: value })
              }
              trackColor={{ false: '#767577', true: '#4fc3f7' }}
              thumbColor={settings.saveLastRoute ? '#fff' : '#f4f3f4'}
            />
          </View>
          <View style={styles.settingRow}>
            <Text style={styles.settingLabel}>Always Show Next 2 km</Text>
            <Switch
              value={settings.autoFocusNext2km}
              onValueChange={(value) =>
                setSettings({ ...settings, autoFocusNext2km: value })
              }
              trackColor={{ false: '#767577', true: '#4fc3f7' }}
              thumbColor={settings.autoFocusNext2km ? '#fff' : '#f4f3f4'}
            />
          </View>
        </View>

        <TouchableOpacity style={styles.signOutButton} onPress={handleSignOut}>
          <LogOut color="#f44336" size={isLargeScreen ? 24 : 20} />
          <Text style={styles.signOutButtonText}>Sign Out</Text>
        </TouchableOpacity>

        <TouchableOpacity style={styles.saveButton} onPress={handleSave}>
          <Text style={styles.saveButtonText}>Save Settings</Text>
        </TouchableOpacity>
      </ScrollView>
    </LinearGradient>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingTop: isLargeScreen ? 60 : 40,
    paddingHorizontal: isLargeScreen ? 40 : 20,
    paddingBottom: 20,
  },
  backButton: {
    padding: 8,
  },
  title: {
    fontSize: isLargeScreen ? 42 : 32,
    fontWeight: '700',
    color: '#fff',
    fontFamily: 'Inter_700Bold',
  },
  content: {
    flex: 1,
    paddingHorizontal: isLargeScreen ? 40 : 20,
  },
  section: {
    marginBottom: isLargeScreen ? 40 : 30,
    backgroundColor: 'rgba(255, 255, 255, 0.05)',
    borderRadius: 16,
    padding: isLargeScreen ? 24 : 20,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.1)',
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 20,
  },
  sectionTitle: {
    fontSize: isLargeScreen ? 24 : 20,
    fontWeight: '600',
    color: '#fff',
    marginLeft: 12,
    fontFamily: 'Inter_600SemiBold',
  },
  optionsContainer: {
    flexDirection: 'row',
    gap: 12,
  },
  optionButton: {
    flex: 1,
    backgroundColor: 'rgba(255, 255, 255, 0.1)',
    padding: isLargeScreen ? 20 : 16,
    borderRadius: 12,
    alignItems: 'center',
    borderWidth: 2,
    borderColor: 'transparent',
  },
  optionButtonActive: {
    backgroundColor: 'rgba(79, 195, 247, 0.2)',
    borderColor: '#4fc3f7',
  },
  optionText: {
    fontSize: isLargeScreen ? 20 : 16,
    color: '#b0bec5',
    fontFamily: 'Inter_600SemiBold',
  },
  optionTextActive: {
    color: '#4fc3f7',
  },
  settingRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 16,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(255, 255, 255, 0.1)',
  },
  settingLabel: {
    fontSize: isLargeScreen ? 20 : 16,
    color: '#fff',
    fontFamily: 'Inter_400Regular',
  },
  sliderContainer: {
    gap: 16,
  },
  sliderLabel: {
    fontSize: isLargeScreen ? 20 : 16,
    color: '#b0bec5',
    fontFamily: 'Inter_400Regular',
  },
  sliderButtons: {
    flexDirection: 'row',
    gap: 12,
  },
  sliderButton: {
    backgroundColor: 'rgba(79, 195, 247, 0.2)',
    width: isLargeScreen ? 60 : 50,
    height: isLargeScreen ? 60 : 50,
    borderRadius: isLargeScreen ? 30 : 25,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
    borderColor: '#4fc3f7',
  },
  sliderButtonText: {
    fontSize: isLargeScreen ? 32 : 24,
    color: '#4fc3f7',
    fontFamily: 'Inter_700Bold',
  },
  saveButton: {
    backgroundColor: '#4fc3f7',
    padding: isLargeScreen ? 24 : 20,
    borderRadius: 16,
    alignItems: 'center',
    marginVertical: isLargeScreen ? 20 : 15,
    shadowColor: '#4fc3f7',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.4,
    shadowRadius: 16,
    elevation: 8,
  },
  saveButtonText: {
    fontSize: isLargeScreen ? 24 : 18,
    fontWeight: '700',
    color: '#fff',
    fontFamily: 'Inter_700Bold',
  },
  signOutButton: {
    flexDirection: 'row',
    backgroundColor: 'rgba(244, 67, 54, 0.2)',
    padding: isLargeScreen ? 20 : 16,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: isLargeScreen ? 40 : 30,
    borderWidth: 2,
    borderColor: '#f44336'
  },
  signOutButtonText: {
    fontSize: isLargeScreen ? 22 : 18,
    fontWeight: '700',
    color: '#f44336',
    fontFamily: 'Inter_700Bold',
    marginLeft: 12,
  },
});
