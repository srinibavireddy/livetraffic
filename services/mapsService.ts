import axios from 'axios';
import AsyncStorage from '@react-native-async-storage/async-storage';

const GOOGLE_MAPS_API_KEY = process.env.EXPO_PUBLIC_GOOGLE_MAPS_API_KEY;
const GEMINI_API_KEY = process.env.EXPO_PUBLIC_GEMINI_API_KEY;
const SAVED_ROUTES_KEY = 'savedRoutes';

export interface SavedRoute {
  start: string;
  destination: string;
  timestamp: number;
}

export interface TrafficSegment {
  coordinates: { latitude: number; longitude: number }[];
  trafficLevel: 'smooth' | 'moderate' | 'heavy' | 'closed';
}

export async function searchPlaces(query: string) {
  if (!GOOGLE_MAPS_API_KEY) {
    console.error('Google Maps API Key is not configured.');
    return [];
  }
  try {
    const response = await axios.get(
      `https://maps.googleapis.com/maps/api/place/autocomplete/json`,
      {
        params: {
          input: query,
          key: GOOGLE_MAPS_API_KEY,
        },
      }
    );
    return response.data.predictions;
  } catch (error) {
    console.error('Place search error:', error);
    return [];
  }
}

export async function getDirections(start: string, destination: string) {
  if (!GOOGLE_MAPS_API_KEY) {
    console.error('Google Maps API Key is not configured.');
    return null;
  }
  try {
    const response = await axios.get(
      `https://maps.googleapis.com/maps/api/directions/json`,
      {
        params: {
          origin: start,
          destination: destination,
          key: GOOGLE_MAPS_API_KEY,
          departure_time: 'now',
          traffic_model: 'best_guess',
        },
      }
    );

    if (response.data.routes.length > 0) {
      const route = response.data.routes[0];
      const leg = route.legs[0];
      
      const coordinates = decodePolyline(route.overview_polyline.points);

      return {
        coordinates,
        distance: leg.distance.text,
        duration: leg.duration_in_traffic?.text || leg.duration.text,
        steps: leg.steps,
      };
    }
    return null;
  } catch (error) {
    console.error('Directions error:', error);
    return null;
  }
}

function decodePolyline(encoded: string) {
  const coordinates: { latitude: number; longitude: number }[] = [];
  let index = 0;
  let lat = 0;
  let lng = 0;

  while (index < encoded.length) {
    let shift = 0;
    let result = 0;
    let byte;

    do {
      byte = encoded.charCodeAt(index++) - 63;
      result |= (byte & 0x1f) << shift;
      shift += 5;
    } while (byte >= 0x20);

    const deltaLat = result & 1 ? ~(result >> 1) : result >> 1;
    lat += deltaLat;

    shift = 0;
    result = 0;

    do {
      byte = encoded.charCodeAt(index++) - 63;
      result |= (byte & 0x1f) << shift;
      shift += 5;
    } while (byte >= 0x20);

    const deltaLng = result & 1 ? ~(result >> 1) : result >> 1;
    lng += deltaLng;

    coordinates.push({
      latitude: lat / 1e5,
      longitude: lng / 1e5,
    });
  }

  return coordinates;
}

export async function analyzeTrafficWithGemini(route: any) {
  if (!GEMINI_API_KEY) {
    console.error('Gemini API Key is not configured.');
    const relevantCoordinates = route.coordinates.slice(0, 50);
    return {
      segments: [{
        coordinates: relevantCoordinates,
        trafficLevel: 'smooth' as const,
      }],
      alerts: [],
    };
  }
  try {
    const prompt = `Analyze the traffic for the next 2km of a route. Based on the provided route data, identify traffic congestion, accidents, or other incidents.
    
    Route data summary:
    - Total steps: ${route.steps.length}
    - First few steps instructions: ${route.steps.slice(0, 3).map((s: any) => s.html_instructions.replace(/<[^>]*>?/gm, '')).join(', ')}

    Your task is to return a valid JSON object with two keys: "segments" and "alerts".
    - "segments": An array of objects, where each object has "segmentIndex" (an index from 0-49 representing a point along the first part of the route) and "trafficLevel" (one of 'smooth', 'moderate', 'heavy', 'closed').
    - "alerts": An array of alert objects. Each object must have "id", "type" ('accident', 'diversion', 'closed', 'police'), and a "message". If no alerts, return an empty array.

    IMPORTANT: The entire response must be ONLY the JSON object, without any markdown, comments, or extra text.

    Example JSON response:
    {
      "segments": [
        {"segmentIndex": 0, "trafficLevel": "smooth"},
        {"segmentIndex": 20, "trafficLevel": "moderate"},
        {"segmentIndex": 40, "trafficLevel": "heavy"}
      ],
      "alerts": [
        {"id": "acc-123", "type": "accident", "message": "Minor accident reported 0.5km ahead."}
      ]
    }`;

    const response = await axios.post(
      `https://generativelanguage.googleapis.com/v1beta/models/gemini-pro:generateContent?key=${GEMINI_API_KEY}`,
      {
        contents: [{ parts: [{ text: prompt }] }],
      }
    );

    let text = response.data.candidates[0].content.parts[0].text;
    text = text.replace(/```json/g, '').replace(/```/g, '').trim();
    
    const analysis = JSON.parse(text);
    
    const segments: TrafficSegment[] = [];
    const analysisSegments = analysis.segments || [];
    analysisSegments.sort((a: any, b: any) => a.segmentIndex - b.segmentIndex);

    const relevantCoordinates = route.coordinates.slice(0, 50);
    let lastIndex = 0;
    let currentLevel: TrafficSegment['trafficLevel'] = 'smooth';

    analysisSegments.forEach((seg: any) => {
      const nextIndex = Math.min(seg.segmentIndex, relevantCoordinates.length);
      if (nextIndex > lastIndex) {
        segments.push({
          coordinates: relevantCoordinates.slice(lastIndex, nextIndex + 1),
          trafficLevel: currentLevel,
        });
      }
      currentLevel = seg.trafficLevel;
      lastIndex = nextIndex;
    });

    if (lastIndex < relevantCoordinates.length) {
      segments.push({
        coordinates: relevantCoordinates.slice(lastIndex),
        trafficLevel: currentLevel,
      });
    }

    return {
      segments: segments.length > 0 ? segments : [{ coordinates: relevantCoordinates, trafficLevel: 'smooth' }],
      alerts: analysis.alerts || [],
    };

  } catch (error) {
    console.error('Gemini analysis error:', error);
    const relevantCoordinates = route.coordinates.slice(0, 50);
    return {
      segments: [{
        coordinates: relevantCoordinates,
        trafficLevel: 'smooth' as const,
      }],
      alerts: [],
    };
  }
}

export async function getSavedRoutes(): Promise<SavedRoute[]> {
  try {
    const stored = await AsyncStorage.getItem(SAVED_ROUTES_KEY);
    if (stored) {
      return JSON.parse(stored);
    }
  } catch (error) {
    console.error('Error loading saved routes:', error);
  }
  return [];
}

export async function saveRoute(route: Omit<SavedRoute, 'timestamp'>) {
  try {
    const routes = await getSavedRoutes();
    const newRoute = { ...route, timestamp: Date.now() };
    
    const existingIndex = routes.findIndex(
      (r) => r.start === route.start && r.destination === route.destination
    );

    if (existingIndex !== -1) {
      routes.splice(existingIndex, 1);
    }
    
    routes.unshift(newRoute);

    const limitedRoutes = routes.slice(0, 10);
    await AsyncStorage.setItem(SAVED_ROUTES_KEY, JSON.stringify(limitedRoutes));
  } catch (error) {
    console.error('Error saving route:', error);
  }
}
