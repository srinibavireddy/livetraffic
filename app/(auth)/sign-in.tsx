import React, { useState } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  Dimensions,
  Alert,
} from 'react-native';
import { Link, useRouter } from 'expo-router';
import { LinearGradient } from 'expo-linear-gradient';
import { AtSign, Lock, LogIn } from 'lucide-react-native';
import { supabase } from '../../lib/supabase';

const { width } = Dimensions.get('window');
const isLargeScreen = width > 768;

export default function SignInScreen() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const router = useRouter();

  const handleSignIn = async () => {
    setLoading(true);
    const { error } = await supabase.auth.signInWithPassword({
      email,
      password,
    });

    if (error) {
      Alert.alert('Sign In Error', error.message);
    } else {
      router.replace('/(app)');
    }
    setLoading(false);
  };

  return (
    <LinearGradient
      colors={['#1a1a2e', '#16213e', '#0f3460']}
      style={styles.container}
    >
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        style={styles.keyboardView}
      >
        <View style={styles.content}>
          <View style={styles.header}>
            <LogIn color="#4fc3f7" size={isLargeScreen ? 80 : 60} />
            <Text style={styles.title}>Welcome Back</Text>
            <Text style={styles.subtitle}>Sign in to access your traffic dashboard</Text>
          </View>

          <View style={styles.inputContainer}>
            <View style={styles.inputWrapper}>
              <AtSign color="#4fc3f7" size={isLargeScreen ? 28 : 24} />
              <TextInput
                style={styles.input}
                placeholder="Email"
                placeholderTextColor="#888"
                value={email}
                onChangeText={setEmail}
                autoCapitalize="none"
                keyboardType="email-address"
              />
            </View>

            <View style={styles.inputWrapper}>
              <Lock color="#f44336" size={isLargeScreen ? 28 : 24} />
              <TextInput
                style={styles.input}
                placeholder="Password"
                placeholderTextColor="#888"
                value={password}
                onChangeText={setPassword}
                secureTextEntry
              />
            </View>
          </View>

          <TouchableOpacity
            style={[styles.button, loading && styles.buttonDisabled]}
            onPress={handleSignIn}
            disabled={loading}
          >
            {loading ? (
              <ActivityIndicator color="#fff" />
            ) : (
              <Text style={styles.buttonText}>Sign In</Text>
            )}
          </TouchableOpacity>

          <Link href="/(auth)/sign-up" asChild>
            <TouchableOpacity>
              <Text style={styles.linkText}>Don't have an account? Sign Up</Text>
            </TouchableOpacity>
          </Link>
        </View>
      </KeyboardAvoidingView>
    </LinearGradient>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  keyboardView: {
    flex: 1,
  },
  content: {
    flex: 1,
    padding: isLargeScreen ? 40 : 20,
    justifyContent: 'center',
  },
  header: {
    alignItems: 'center',
    marginBottom: isLargeScreen ? 60 : 40,
  },
  title: {
    fontSize: isLargeScreen ? 56 : 36,
    fontWeight: '700',
    color: '#fff',
    marginTop: 20,
    fontFamily: 'Inter_700Bold',
    textAlign: 'center',
  },
  subtitle: {
    fontSize: isLargeScreen ? 24 : 18,
    color: '#b0bec5',
    marginTop: 12,
    fontFamily: 'Inter_400Regular',
    textAlign: 'center',
  },
  inputContainer: {
    marginBottom: isLargeScreen ? 40 : 30,
  },
  inputWrapper: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(255, 255, 255, 0.1)',
    borderRadius: 16,
    paddingHorizontal: isLargeScreen ? 24 : 16,
    paddingVertical: isLargeScreen ? 20 : 14,
    marginBottom: 20,
    borderWidth: 2,
    borderColor: 'rgba(79, 195, 247, 0.3)',
  },
  input: {
    flex: 1,
    marginLeft: 12,
    fontSize: isLargeScreen ? 24 : 18,
    color: '#fff',
    fontFamily: 'Inter_400Regular',
  },
  button: {
    backgroundColor: '#4fc3f7',
    alignItems: 'center',
    justifyContent: 'center',
    padding: isLargeScreen ? 28 : 20,
    borderRadius: 16,
    marginBottom: 20,
  },
  buttonDisabled: {
    backgroundColor: '#455a64',
  },
  buttonText: {
    fontSize: isLargeScreen ? 28 : 20,
    fontWeight: '700',
    color: '#fff',
    fontFamily: 'Inter_700Bold',
  },
  linkText: {
    fontSize: isLargeScreen ? 18 : 16,
    color: '#4fc3f7',
    textAlign: 'center',
    fontFamily: 'Inter_600SemiBold',
  },
});
