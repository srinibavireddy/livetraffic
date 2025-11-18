import React from 'react';
import { TouchableOpacity, StyleSheet, Dimensions } from 'react-native';
import { useRouter } from 'expo-router';
import { Settings } from 'lucide-react-native';

const { width } = Dimensions.get('window');
const isLargeScreen = width > 768;

export function SettingsButton() {
  const router = useRouter();

  return (
    <TouchableOpacity
      style={styles.settingsButton}
      onPress={() => router.push('/(app)/settings')}
    >
      <Settings color="#fff" size={isLargeScreen ? 32 : 24} />
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  settingsButton: {
    position: 'absolute',
    top: isLargeScreen ? 40 : 20,
    right: isLargeScreen ? 40 : 20,
    zIndex: 10,
    padding: 12,
    backgroundColor: 'rgba(255, 255, 255, 0.1)',
    borderRadius: 12,
  },
});
