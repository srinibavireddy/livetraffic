import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  FlatList,
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  Dimensions,
} from 'react-native';
import { useRouter } from 'expo-router';
import { LinearGradient } from 'expo-linear-gradient';
import { MapPin, Navigation, Clock, Bookmark } from 'lucide-react-native';
import Animated, { useAnimatedStyle, useSharedValue, withDelay, withTiming } from 'react-native-reanimated';
import { searchPlaces, SavedRoute, getSavedRoutes, saveRoute } from '../../services/mapsService';
import { SettingsButton } from '../../components/SettingsButton';

const { width } = Dimensions.get('window');
const isLargeScreen = width > 768;

const AnimatedTouchableOpacity = Animated.createAnimatedComponent(TouchableOpacity);

export default function HomeScreen() {
  const router = useRouter();
  const [startLocation, setStartLocation] = useState('');
  const [destination, setDestination] = useState('');
  const [startSuggestions, setStartSuggestions] = useState<any[]>([]);
  const [destSuggestions, setDestSuggestions] = useState<any[]>([]);
  const [activeInput, setActiveInput] = useState<'start' | 'destination' | null>(null);
  const [loading, setLoading] = useState(false);
  const [savedRoutes, setSavedRoutes] = useState<SavedRoute[]>([]);

  // Animation values
  const headerOpacity = useSharedValue(0);
  const headerTranslateY = useSharedValue(20);
  const inputOpacity = useSharedValue(0);
  const inputTranslateY = useSharedValue(20);
  const savedRoutesOpacity = useSharedValue(0);
  const buttonOpacity = useSharedValue(0);
  const buttonScale = useSharedValue(0.9);

  useEffect(() => {
    loadSavedRoutes();

    // Trigger animations
    headerOpacity.value = withTiming(1, { duration: 500 });
    headerTranslateY.value = withTiming(0, { duration: 500 });

    inputOpacity.value = withDelay(200, withTiming(1, { duration: 500 }));
    inputTranslateY.value = withDelay(200, withTiming(0, { duration: 500 }));
    
    savedRoutesOpacity.value = withDelay(400, withTiming(1, { duration: 500 }));

    buttonOpacity.value = withDelay(600, withTiming(1, { duration: 500 }));
    buttonScale.value = withDelay(600, withTiming(1, { duration: 500 }));
  }, []);

  const animatedHeaderStyle = useAnimatedStyle(() => ({
    opacity: headerOpacity.value,
    transform: [{ translateY: headerTranslateY.value }],
  }));

  const animatedInputStyle = useAnimatedStyle(() => ({
    opacity: inputOpacity.value,
    transform: [{ translateY: inputTranslateY.value }],
  }));

  const animatedSavedRoutesStyle = useAnimatedStyle(() => ({
    opacity: savedRoutesOpacity.value,
  }));

  const animatedButtonStyle = useAnimatedStyle(() => ({
    opacity: buttonOpacity.value,
    transform: [{ scale: buttonScale.value }],
  }));

  const loadSavedRoutes = async () => {
    const routes = await getSavedRoutes();
    setSavedRoutes(routes);
  };

  const handleSearch = async (query: string, type: 'start' | 'destination') => {
    if (query.length < 3) {
      if (type === 'start') setStartSuggestions([]);
      else setDestSuggestions([]);
      return;
    }

    setLoading(true);
    try {
      const results = await searchPlaces(query);
      if (type === 'start') {
        setStartSuggestions(results);
      } else {
        setDestSuggestions(results);
      }
    } catch (error) {
      console.error('Search error:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleSelectPlace = (place: any, type: 'start' | 'destination') => {
    if (type === 'start') {
      setStartLocation(place.description);
      setStartSuggestions([]);
      setActiveInput(null);
    } else {
      setDestination(place.description);
      setDestSuggestions([]);
      setActiveInput(null);
    }
  };

  const handleStartJourney = async () => {
    if (!startLocation || !destination) {
      return;
    }

    await saveRoute({ start: startLocation, destination });
    
    router.push({
      pathname: '/(app)/map-display',
      params: {
        start: startLocation,
        destination: destination,
      },
    });
  };

  const handleSavedRoute = (route: SavedRoute) => {
    setStartLocation(route.start);
    setDestination(route.destination);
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
          <SettingsButton />

          <Animated.View style={[styles.header, animatedHeaderStyle]}>
            <Navigation color="#4fc3f7" size={isLargeScreen ? 80 : 60} />
            <Text style={styles.title}>Traffic Preview Display</Text>
            <Text style={styles.subtitle}>Live traffic monitoring for the next 2 km</Text>
          </Animated.View>

          <Animated.View style={[styles.inputContainer, animatedInputStyle]}>
            <View style={styles.inputWrapper}>
              <MapPin color="#4fc3f7" size={isLargeScreen ? 28 : 24} />
              <TextInput
                style={styles.input}
                placeholder="Enter start location"
                placeholderTextColor="#888"
                value={startLocation}
                onChangeText={(text) => {
                  setStartLocation(text);
                  handleSearch(text, 'start');
                }}
                onFocus={() => setActiveInput('start')}
              />
            </View>

            {activeInput === 'start' && startSuggestions.length > 0 && (
              <View style={styles.suggestionsContainer}>
                <FlatList
                  data={startSuggestions}
                  keyExtractor={(item) => item.place_id}
                  renderItem={({ item }) => (
                    <TouchableOpacity
                      style={styles.suggestionItem}
                      onPress={() => handleSelectPlace(item, 'start')}
                    >
                      <MapPin color="#4fc3f7" size={18} />
                      <Text style={styles.suggestionText}>{item.description}</Text>
                    </TouchableOpacity>
                  )}
                  style={styles.suggestionsList}
                />
              </View>
            )}

            <View style={styles.inputWrapper}>
              <Navigation color="#f44336" size={isLargeScreen ? 28 : 24} />
              <TextInput
                style={styles.input}
                placeholder="Enter destination"
                placeholderTextColor="#888"
                value={destination}
                onChangeText={(text) => {
                  setDestination(text);
                  handleSearch(text, 'destination');
                }}
                onFocus={() => setActiveInput('destination')}
              />
            </View>

            {activeInput === 'destination' && destSuggestions.length > 0 && (
              <View style={styles.suggestionsContainer}>
                <FlatList
                  data={destSuggestions}
                  keyExtractor={(item) => item.place_id}
                  renderItem={({ item }) => (
                    <TouchableOpacity
                      style={styles.suggestionItem}
                      onPress={() => handleSelectPlace(item, 'destination')}
                    >
                      <Navigation color="#f44336" size={18} />
                      <Text style={styles.suggestionText}>{item.description}</Text>
                    </TouchableOpacity>
                  )}
                  style={styles.suggestionsList}
                />
              </View>
            )}
          </Animated.View>

          {savedRoutes.length > 0 && (
            <Animated.View style={[styles.savedRoutesContainer, animatedSavedRoutesStyle]}>
              <View style={styles.savedRoutesHeader}>
                <Bookmark color="#4fc3f7" size={isLargeScreen ? 24 : 20} />
                <Text style={styles.savedRoutesTitle}>Saved Routes</Text>
              </View>
              <FlatList
                data={savedRoutes.slice(0, 3)}
                horizontal
                showsHorizontalScrollIndicator={false}
                keyExtractor={(item, index) => index.toString()}
                renderItem={({ item }) => (
                  <TouchableOpacity
                    style={styles.savedRouteCard}
                    onPress={() => handleSavedRoute(item)}
                  >
                    <Text style={styles.savedRouteText} numberOfLines={1}>
                      {item.start}
                    </Text>
                    <Text style={styles.savedRouteArrow}>→</Text>
                    <Text style={styles.savedRouteText} numberOfLines={1}>
                      {item.destination}
                    </Text>
                  </TouchableOpacity>
                )}
              />
            </Animated.View>
          )}

          <AnimatedTouchableOpacity
            style={[
              styles.startButton,
              (!startLocation || !destination) && styles.startButtonDisabled,
              animatedButtonStyle,
            ]}
            onPress={handleStartJourney}
            disabled={!startLocation || !destination || loading}
          >
            {loading ? (
              <ActivityIndicator color="#fff" size="large" />
            ) : (
              <>
                <Clock color="#fff" size={isLargeScreen ? 28 : 24} />
                <Text style={styles.startButtonText}>Start Traffic Preview</Text>
              </>
            )}
          </AnimatedTouchableOpacity>

          <View style={styles.legend}>
            <Text style={styles.legendTitle}>Traffic Legend</Text>
            <View style={styles.legendItems}>
              <View style={styles.legendItem}>
                <View style={[styles.legendColor, { backgroundColor: '#4caf50' }]} />
                <Text style={styles.legendText}>Smooth</Text>
              </View>
              <View style={styles.legendItem}>
                <View style={[styles.legendColor, { backgroundColor: '#ff9800' }]} />
                <Text style={styles.legendText}>Moderate</Text>
              </View>
              <View style={styles.legendItem}>
                <View style={[styles.legendColor, { backgroundColor: '#f44336' }]} />
                <Text style={styles.legendText}>Heavy</Text>
              </View>
              <View style={styles.legendItem}>
                <View style={[styles.legendColor, { backgroundColor: '#000' }]} />
                <Text style={styles.legendText}>Closed</Text>
              </View>
            </View>
          </View>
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
  suggestionsContainer: {
    backgroundColor: 'rgba(30, 30, 46, 0.95)',
    borderRadius: 12,
    marginBottom: 20,
    maxHeight: isLargeScreen ? 300 : 200,
    borderWidth: 1,
    borderColor: 'rgba(79, 195, 247, 0.3)',
  },
  suggestionsList: {
    padding: 8,
  },
  suggestionItem: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: isLargeScreen ? 16 : 12,
    borderRadius: 8,
  },
  suggestionText: {
    marginLeft: 12,
    fontSize: isLargeScreen ? 20 : 16,
    color: '#fff',
    fontFamily: 'Inter_400Regular',
    flex: 1,
  },
  savedRoutesContainer: {
    marginBottom: isLargeScreen ? 40 : 30,
  },
  savedRoutesHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 16,
  },
  savedRoutesTitle: {
    fontSize: isLargeScreen ? 22 : 18,
    color: '#fff',
    marginLeft: 8,
    fontFamily: 'Inter_600SemiBold',
  },
  savedRouteCard: {
    backgroundColor: 'rgba(255, 255, 255, 0.1)',
    borderRadius: 12,
    padding: isLargeScreen ? 20 : 16,
    marginRight: 16,
    minWidth: isLargeScreen ? 300 : 200,
    borderWidth: 1,
    borderColor: 'rgba(79, 195, 247, 0.3)',
  },
  savedRouteText: {
    fontSize: isLargeScreen ? 18 : 14,
    color: '#fff',
    fontFamily: 'Inter_400Regular',
    marginBottom: 4,
  },
  savedRouteArrow: {
    fontSize: isLargeScreen ? 24 : 20,
    color: '#4fc3f7',
    marginVertical: 4,
  },
  startButton: {
    backgroundColor: '#4fc3f7',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    padding: isLargeScreen ? 28 : 20,
    borderRadius: 16,
    marginBottom: isLargeScreen ? 40 : 30,
    shadowColor: '#4fc3f7',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.4,
    shadowRadius: 16,
    elevation: 8,
  },
  startButtonDisabled: {
    backgroundColor: '#455a64',
    shadowOpacity: 0,
  },
  startButtonText: {
    fontSize: isLargeScreen ? 28 : 20,
    fontWeight: '700',
    color: '#fff',
    marginLeft: 12,
    fontFamily: 'Inter_700Bold',
  },
  legend: {
    backgroundColor: 'rgba(255, 255, 255, 0.05)',
    borderRadius: 16,
    padding: isLargeScreen ? 24 : 16,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.1)',
  },
  legendTitle: {
    fontSize: isLargeScreen ? 22 : 18,
    fontWeight: '600',
    color: '#fff',
    marginBottom: 16,
    fontFamily: 'Inter_600SemiBold',
  },
  legendItems: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    flexWrap: 'wrap',
  },
  legendItem: {
    flexDirection: 'row',
    alignItems: 'center',
    marginRight: 20,
    marginBottom: 8,
  },
  legendColor: {
    width: isLargeScreen ? 28 : 24,
    height: isLargeScreen ? 28 : 24,
    borderRadius: isLargeScreen ? 14 : 12,
    marginRight: 8,
  },
  legendText: {
    fontSize: isLargeScreen ? 18 : 16,
    color: '#b0bec5',
    fontFamily: 'Inter_400Regular',
  },
});
