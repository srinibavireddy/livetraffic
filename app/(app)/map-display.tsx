import React, { useState, useEffect, useRef } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Dimensions,
  ActivityIndicator,
  ScrollView,
  Platform,
} from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import MapView, { Marker, Polyline, PROVIDER_GOOGLE } from 'react-native-maps';
import { ArrowLeft, AlertTriangle, Construction, XCircle, Shield, Clock } from 'lucide-react-native';
import { getDirections, TrafficSegment, analyzeTrafficWithGemini } from '../../services/mapsService';
import { getSettings } from '../../services/settingsService';

const { width } = Dimensions.get('window');
const isLargeScreen = width > 768;

const darkMapStyle = [
  { elementType: 'geometry', stylers: [{ color: '#242f3e' }] },
  { elementType: 'labels.text.stroke', stylers: [{ color: '#242f3e' }] },
  { elementType: 'labels.text.fill', stylers: [{ color: '#746855' }] },
  { featureType: 'administrative.locality', elementType: 'labels.text.fill', stylers: [{ color: '#d59563' }] },
  { featureType: 'poi', elementType: 'labels.text.fill', stylers: [{ color: '#d59563' }] },
  { featureType: 'poi.park', elementType: 'geometry', stylers: [{ color: '#263c3f' }] },
  { featureType: 'poi.park', elementType: 'labels.text.fill', stylers: [{ color: '#6b9a76' }] },
  { featureType: 'road', elementType: 'geometry', stylers: [{ color: '#38414e' }] },
  { featureType: 'road', elementType: 'geometry.stroke', stylers: [{ color: '#212a37' }] },
  { featureType: 'road', elementType: 'labels.text.fill', stylers: [{ color: '#9ca5b3' }] },
  { featureType: 'road.highway', elementType: 'geometry', stylers: [{ color: '#746855' }] },
  { featureType: 'road.highway', elementType: 'geometry.stroke', stylers: [{ color: '#1f2835' }] },
  { featureType: 'road.highway', elementType: 'labels.text.fill', stylers: [{ color: '#f3d19c' }] },
  { featureType: 'transit', elementType: 'geometry', stylers: [{ color: '#2f3948' }] },
  { featureType: 'transit.station', elementType: 'labels.text.fill', stylers: [{ color: '#d59563' }] },
  { featureType: 'water', elementType: 'geometry', stylers: [{ color: '#17263c' }] },
  { featureType: 'water', elementType: 'labels.text.fill', stylers: [{ color: '#515c6d' }] },
  { featureType: 'water', elementType: 'labels.text.stroke', stylers: [{ color: '#17263c' }] },
];

interface Alert {
  id: string;
  type: 'accident' | 'diversion' | 'closed' | 'police';
  message: string;
}

export default function MapDisplayScreen() {
  const params = useLocalSearchParams();
  const router = useRouter();
  const mapRef = useRef<MapView>(null);

  const [loading, setLoading] = useState(true);
  const [route, setRoute] = useState<any>(null);
  const [trafficSegments, setTrafficSegments] = useState<TrafficSegment[]>([]);
  const [alerts, setAlerts] = useState<Alert[]>([]);
  const [eta, setEta] = useState('');
  const [distance, setDistance] = useState('');
  const [refreshInterval, setRefreshInterval] = useState(30);
  const [isDark, setIsDark] = useState(true);

  useEffect(() => {
    loadSettings();
    fetchRoute();
  }, []);

  useEffect(() => {
    if (refreshInterval > 0 && params.start && params.destination) {
      const interval = setInterval(() => {
        fetchRoute();
      }, refreshInterval * 1000);
      return () => clearInterval(interval);
    }
  }, [refreshInterval, params.start, params.destination]);

  const loadSettings = async () => {
    const settings = await getSettings();
    setRefreshInterval(settings.refreshInterval);
    setIsDark(settings.theme === 'dark');
  };

  const fetchRoute = async () => {
    if (!params.start || !params.destination) {
      setLoading(false);
      return;
    }
    try {
      const result = await getDirections(
        params.start as string,
        params.destination as string
      );

      if (result) {
        setRoute(result);
        setEta(result.duration);
        setDistance(result.distance);

        const analysis = await analyzeTrafficWithGemini(result);
        setTrafficSegments(analysis.segments);
        setAlerts(analysis.alerts);

        if (mapRef.current && result.coordinates.length > 0) {
          const first2km = result.coordinates.slice(0, Math.min(50, result.coordinates.length));
          if (first2km.length > 0) {
            mapRef.current.fitToCoordinates(first2km, {
              edgePadding: { top: 100, right: 100, bottom: 100, left: 100 },
              animated: true,
            });
          }
        }
      }
    } catch (error) {
      console.error('Error fetching route:', error);
    } finally {
      setLoading(false);
    }
  };

  const getTrafficColor = (level: string) => {
    switch (level) {
      case 'smooth': return '#4caf50';
      case 'moderate': return '#ff9800';
      case 'heavy': return '#f44336';
      case 'closed': return '#000000';
      default: return '#4fc3f7';
    }
  };

  const getAlertIcon = (type: string) => {
    switch (type) {
      case 'accident': return <AlertTriangle color="#f44336" size={isLargeScreen ? 32 : 24} />;
      case 'diversion': return <Construction color="#ff9800" size={isLargeScreen ? 32 : 24} />;
      case 'closed': return <XCircle color="#000" size={isLargeScreen ? 32 : 24} />;
      case 'police': return <Shield color="#2196f3" size={isLargeScreen ? 32 : 24} />;
      default: return <AlertTriangle color="#f44336" size={isLargeScreen ? 32 : 24} />;
    }
  };

  if (loading) {
    return (
      <View style={[styles.container, styles.loadingContainer]}>
        <ActivityIndicator size="large" color="#4fc3f7" />
        <Text style={styles.loadingText}>Loading traffic data...</Text>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <MapView
        ref={mapRef}
        provider={PROVIDER_GOOGLE}
        style={styles.map}
        initialRegion={{
          latitude: route?.coordinates[0]?.latitude || 37.78825,
          longitude: route?.coordinates[0]?.longitude || -122.4324,
          latitudeDelta: 0.05,
          longitudeDelta: 0.05,
        }}
        customMapStyle={Platform.OS !== 'web' && isDark ? darkMapStyle : []}
      >
        {trafficSegments.map((segment, index) => (
          <Polyline
            key={`segment-${index}`}
            coordinates={segment.coordinates}
            strokeColor={getTrafficColor(segment.trafficLevel)}
            strokeWidth={isLargeScreen ? 8 : 6}
          />
        ))}

        {route?.coordinates[0] && (
          <Marker
            coordinate={route.coordinates[0]}
            title="Start"
            pinColor="#4fc3f7"
          />
        )}

        {route?.coordinates[route.coordinates.length - 1] && (
          <Marker
            coordinate={route.coordinates[route.coordinates.length - 1]}
            title="Destination"
            pinColor="#f44336"
          />
        )}
      </MapView>

      <TouchableOpacity style={styles.backButton} onPress={() => router.back()}>
        <ArrowLeft color="#fff" size={isLargeScreen ? 32 : 24} />
      </TouchableOpacity>

      <View style={styles.statsContainer}>
        <View style={styles.statCard}>
          <Clock color="#4fc3f7" size={isLargeScreen ? 32 : 24} />
          <Text style={styles.statValue}>{eta}</Text>
          <Text style={styles.statLabel}>ETA</Text>
        </View>
        <View style={styles.statCard}>
          <Text style={styles.statValue}>{distance}</Text>
          <Text style={styles.statLabel}>Distance</Text>
        </View>
        <View style={styles.statCard}>
          <Text style={styles.statValue}>2 km</Text>
          <Text style={styles.statLabel}>Preview Range</Text>
        </View>
      </View>

      {alerts.length > 0 && (
        <View style={styles.alertsContainer}>
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            style={styles.alertsScroll}
          >
            {alerts.map((alert) => (
              <View key={alert.id} style={styles.alertCard}>
                {getAlertIcon(alert.type)}
                <Text style={styles.alertText}>{alert.message}</Text>
              </View>
            ))}
          </ScrollView>
        </View>
      )}

      <View style={styles.legendContainer}>
        <Text style={styles.legendTitle}>Traffic Status</Text>
        <View style={styles.legendItems}>
          <View style={styles.legendItem}>
            <View style={[styles.legendDot, { backgroundColor: '#4caf50' }]} />
            <Text style={styles.legendText}>Smooth</Text>
          </View>
          <View style={styles.legendItem}>
            <View style={[styles.legendDot, { backgroundColor: '#ff9800' }]} />
            <Text style={styles.legendText}>Moderate</Text>
          </View>
          <View style={styles.legendItem}>
            <View style={[styles.legendDot, { backgroundColor: '#f44336' }]} />
            <Text style={styles.legendText}>Heavy</Text>
          </View>
          <View style={styles.legendItem}>
            <View style={[styles.legendDot, { backgroundColor: '#000' }]} />
            <Text style={styles.legendText}>Closed</Text>
          </View>
        </View>
      </View>

      <View style={styles.refreshIndicator}>
        <Text style={styles.refreshText}>Auto-refresh: {refreshInterval}s</Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#000',
  },
  loadingContainer: {
    justifyContent: 'center',
    alignItems: 'center',
  },
  loadingText: {
    marginTop: 20,
    fontSize: isLargeScreen ? 24 : 18,
    color: '#fff',
    fontFamily: 'Inter_400Regular',
  },
  map: {
    width: '100%',
    height: '100%',
  },
  backButton: {
    position: 'absolute',
    top: isLargeScreen ? 40 : 20,
    left: isLargeScreen ? 40 : 20,
    backgroundColor: 'rgba(0, 0, 0, 0.7)',
    padding: isLargeScreen ? 16 : 12,
    borderRadius: 12,
    zIndex: 10,
  },
  statsContainer: {
    position: 'absolute',
    top: isLargeScreen ? 40 : 20,
    right: isLargeScreen ? 40 : 20,
    flexDirection: 'row',
    gap: 12,
    zIndex: 10,
  },
  statCard: {
    backgroundColor: 'rgba(0, 0, 0, 0.8)',
    padding: isLargeScreen ? 20 : 16,
    borderRadius: 12,
    alignItems: 'center',
    minWidth: isLargeScreen ? 120 : 90,
    borderWidth: 1,
    borderColor: 'rgba(79, 195, 247, 0.3)',
  },
  statValue: {
    fontSize: isLargeScreen ? 28 : 20,
    fontWeight: '700',
    color: '#fff',
    marginTop: 8,
    fontFamily: 'Inter_700Bold',
  },
  statLabel: {
    fontSize: isLargeScreen ? 16 : 12,
    color: '#b0bec5',
    marginTop: 4,
    fontFamily: 'Inter_400Regular',
  },
  alertsContainer: {
    position: 'absolute',
    top: isLargeScreen ? 160 : 120,
    right: isLargeScreen ? 40 : 20,
    maxWidth: isLargeScreen ? 400 : 300,
    zIndex: 10,
  },
  alertsScroll: {
    maxHeight: isLargeScreen ? 300 : 200,
  },
  alertCard: {
    backgroundColor: 'rgba(0, 0, 0, 0.9)',
    padding: isLargeScreen ? 20 : 16,
    borderRadius: 12,
    marginBottom: 12,
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 2,
    borderColor: '#f44336',
    minWidth: isLargeScreen ? 350 : 250,
  },
  alertText: {
    fontSize: isLargeScreen ? 18 : 14,
    color: '#fff',
    marginLeft: 12,
    flex: 1,
    fontFamily: 'Inter_600SemiBold',
  },
  legendContainer: {
    position: 'absolute',
    bottom: isLargeScreen ? 40 : 20,
    left: isLargeScreen ? 40 : 20,
    backgroundColor: 'rgba(0, 0, 0, 0.8)',
    padding: isLargeScreen ? 24 : 16,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.2)',
    zIndex: 10,
  },
  legendTitle: {
    fontSize: isLargeScreen ? 20 : 16,
    fontWeight: '600',
    color: '#fff',
    marginBottom: 12,
    fontFamily: 'Inter_600SemiBold',
  },
  legendItems: {
    gap: 8,
  },
  legendItem: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  legendDot: {
    width: isLargeScreen ? 20 : 16,
    height: isLargeScreen ? 20 : 16,
    borderRadius: isLargeScreen ? 10 : 8,
    marginRight: 8,
  },
  legendText: {
    fontSize: isLargeScreen ? 18 : 14,
    color: '#b0bec5',
    fontFamily: 'Inter_400Regular',
  },
  refreshIndicator: {
    position: 'absolute',
    bottom: isLargeScreen ? 40 : 20,
    right: isLargeScreen ? 40 : 20,
    backgroundColor: 'rgba(79, 195, 247, 0.2)',
    padding: isLargeScreen ? 16 : 12,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#4fc3f7',
  },
  refreshText: {
    fontSize: isLargeScreen ? 16 : 12,
    color: '#4fc3f7',
    fontFamily: 'Inter_600SemiBold',
  },
});
