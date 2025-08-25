import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
} from 'react-native';
import MapView, { Marker, Circle } from 'react-native-maps';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import { Image } from 'expo-image';
import feedService from '../../services/feedService';
import PostDetail from '../../components/profile/PostDetail';

export default function MapTab() {
  // Ottawa, Canada coordinates
  const [region, setRegion] = useState({
    latitude: 45.4215,
    longitude: -75.6972,
    latitudeDelta: 0.0922,
    longitudeDelta: 0.0421,
  });

  const [mapType, setMapType] = useState<'standard' | 'satellite' | 'hybrid'>('standard');
  const mapRef = useRef<MapView | null>(null);

  type MapLocation = {
    id: string;
    name?: string;
    description?: string;
    coordinate: { latitude: number; longitude: number };
    posts: {
      id: string;
      imageUrl?: string; // first media or undefined
      userImage?: string; // fallback user pfp
      user: string; // username or name
      caption?: string;
    }[];
  };

  type DisplayLocation = {
    id: string;
    name?: string;
    description?: string;
    coordinate: { latitude: number; longitude: number };
    posts: {
      id: string;
      imageUrl?: string;
      userImage?: string;
      user: string;
      caption?: string;
    }[];
    sourceIds: string[]; // original location ids included in this display item
  };

  const [publicPosts, setPublicPosts] = useState<any[]>([]);
  const [isLoadingPosts, setIsLoadingPosts] = useState(false);
  const [selectedPostId, setSelectedPostId] = useState<string | null>(null);
  const [showPostDetail, setShowPostDetail] = useState(false);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        setIsLoadingPosts(true);
        const resp = await feedService.getMainFeed(1, 100);
        if (cancelled) return;
        const posts = (resp?.posts || []).filter((p: any) => p.location && typeof p.location.latitude === 'number' && typeof p.location.longitude === 'number');
        setPublicPosts(posts);
      } catch (e) {
        setPublicPosts([]);
      } finally {
        if (!cancelled) setIsLoadingPosts(false);
      }
    })();
    return () => { cancelled = true };
  }, []);

  const [selectedLocationId, setSelectedLocationId] = useState<string | null>(null);
  
  const metersPerDegreeLat = 111320; // approx
  const metersPerDegreeLon = (lat: number) => 111320 * Math.cos((lat * Math.PI) / 180);
  const approximateDistanceMeters = (
    a: { latitude: number; longitude: number },
    b: { latitude: number; longitude: number }
  ) => {
    const dLat = (a.latitude - b.latitude) * metersPerDegreeLat;
    const dLon = (a.longitude - b.longitude) * metersPerDegreeLon((a.latitude + b.latitude) / 2);
    return Math.sqrt(dLat * dLat + dLon * dLon);
  };

  const clusterThresholdMeters = (latDelta: number) => {
    if (latDelta < 0.02) return 300; // zoomed in
    if (latDelta < 0.05) return 700;
    if (latDelta < 0.1) return 1500;
    if (latDelta < 0.2) return 3000;
    return 6000; // far out
  };

  const displayLocations: DisplayLocation[] = useMemo(() => {
    const threshold = clusterThresholdMeters(region.latitudeDelta);
    const clusters: DisplayLocation[] = [];

    const baseLocations: MapLocation[] = publicPosts.map((p: any) => ({
      id: p._id,
      name: p.location?.name,
      coordinate: { latitude: p.location.latitude, longitude: p.location.longitude },
      posts: [
        {
          id: p._id,
          imageUrl: Array.isArray(p.mediaUrls) && p.mediaUrls.length > 0 ? p.mediaUrls[0] : undefined,
          userImage: p.user?.image,
          user: p.user?.username ? `@${p.user.username}` : (p.user?.name || 'User'),
          caption: typeof p.text === 'string' ? p.text : undefined,
        }
      ]
    }));

    baseLocations.forEach((loc) => {
      // try to find a cluster center within threshold
      let targetIndex = -1;
      for (let i = 0; i < clusters.length; i++) {
        const c = clusters[i];
        const dist = approximateDistanceMeters(c.coordinate, loc.coordinate);
        if (dist <= threshold) {
          targetIndex = i;
          break;
        }
      }
      if (targetIndex === -1) {
        clusters.push({
          id: loc.id,
          name: loc.name,
          description: undefined,
          coordinate: { ...loc.coordinate },
          posts: [...loc.posts],
          sourceIds: [loc.id],
        });
      } else {
        const c = clusters[targetIndex];
        // update centroid (simple mean)
        const total = c.sourceIds.length + 1;
        c.coordinate = {
          latitude: (c.coordinate.latitude * c.sourceIds.length + loc.coordinate.latitude) / total,
          longitude: (c.coordinate.longitude * c.sourceIds.length + loc.coordinate.longitude) / total,
        };
        c.posts = [...c.posts, ...loc.posts];
        c.sourceIds = [...c.sourceIds, loc.id];
        if (c.sourceIds.length > 1) {
          c.id = `cluster-${c.sourceIds.sort().join('-')}`;
          c.name = c.name || 'Nearby Area';
          c.description = 'Posts from nearby spots grouped together.';
        }
      }
    });

    // sort by number of posts desc for consistent z-order
    clusters.sort((a, b) => b.posts.length - a.posts.length);
    return clusters;
  }, [publicPosts, region.latitudeDelta]);

  const selectedLocation = useMemo(
    () => displayLocations.find((l: DisplayLocation) => l.id === selectedLocationId) || null,
    [displayLocations, selectedLocationId]
  );

  const handleMapTypeToggle = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    const types = ['standard', 'satellite', 'hybrid'] as const;
    const currentIndex = types.indexOf(mapType);
    const nextIndex = (currentIndex + 1) % types.length;
    setMapType(types[nextIndex]);
  };

  const handleCenterOnOttawa = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    setRegion({
      latitude: 45.4215,
      longitude: -75.6972,
      latitudeDelta: 0.0922,
      longitudeDelta: 0.0421,
    });
  };

  const handleSelectLocation = (id: string) => {
    Haptics.selectionAsync();
    setSelectedLocationId(id);
    const loc = displayLocations.find((l: DisplayLocation) => l.id === id);
    if (loc && mapRef.current) {
      mapRef.current.animateToRegion(
        {
          latitude: loc.coordinate.latitude,
          longitude: loc.coordinate.longitude,
          latitudeDelta: 0.02,
          longitudeDelta: 0.02,
        },
        300
      );
    }
  };

  const handleCloseDetails = () => {
    setSelectedLocationId(null);
  };

  const handleOpenPost = (postId: string) => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    setSelectedPostId(postId);
    setShowPostDetail(true);
  };

  const mapTypeIcon = () => {
    switch (mapType) {
      case 'satellite':
        return 'satellite-variant';
      case 'hybrid':
        return 'layers';
      default:
        return 'map';
    }
  };

  const mapTypeLabel = () => {
    switch (mapType) {
      case 'satellite':
        return 'Satellite';
      case 'hybrid':
        return 'Hybrid';
      default:
        return 'Standard';
    }
  };

  return (
    <View style={styles.container}>
      {/* Map Controls */}
      <View style={styles.controlsContainer}>
        <TouchableOpacity 
          style={styles.controlButton}
          onPress={handleMapTypeToggle}
          activeOpacity={0.8}
        >
          <MaterialCommunityIcons 
            name={mapTypeIcon()} 
            size={20} 
            color="#fff" 
          />
          <Text style={styles.controlText}>{mapTypeLabel()}</Text>
        </TouchableOpacity>

        <TouchableOpacity 
          style={styles.controlButton}
          onPress={handleCenterOnOttawa}
          activeOpacity={0.8}
        >
          <MaterialCommunityIcons 
            name="crosshairs-gps" 
            size={20} 
            color="#fff" 
          />
          <Text style={styles.controlText}>Center</Text>
        </TouchableOpacity>
      </View>

      {/* Map */}
      <MapView
        style={styles.map}
        ref={(ref) => { mapRef.current = ref; }}
        region={region}
        onRegionChangeComplete={setRegion}
        mapType={mapType}
        showsUserLocation={true}
        showsMyLocationButton={false}
        showsCompass={true}
        showsScale={true}
        showsBuildings={true}
        showsTraffic={false}
        showsIndoors={true}
        loadingEnabled={true}
        loadingIndicatorColor="#6D28D9"
        loadingBackgroundColor="#000"
      >
        {displayLocations.map((loc) => (
          <Marker
            key={loc.id}
            coordinate={loc.coordinate}
            onPress={() => handleSelectLocation(loc.id)}
            tracksViewChanges={false}
          >
            <View style={styles.markerContainer}>
              <View style={styles.markerShadow} />
              <View style={[
                styles.markerCircle,
                selectedLocationId === loc.id && styles.markerCircleSelected,
                selectedLocationId === loc.id && styles.markerCircleActive
              ]}>
                {loc.posts[0]?.imageUrl ? (
                  <Image
                    source={{ uri: loc.posts[0]?.imageUrl }}
                    style={styles.markerImage}
                    contentFit="cover"
                  />
                ) : (
                  <View style={styles.markerFallbackUser}>
                    {loc.posts[0]?.userImage ? (
                      <Image source={{ uri: loc.posts[0]?.userImage }} style={styles.markerImage} contentFit="cover" />
                    ) : (
                      <MaterialCommunityIcons name="account" size={24} color="#6D28D9" />
                    )}
                  </View>
                )}
              </View>
              {loc.posts.length > 1 && (
                <View style={styles.markerBadge}>
                  <Text style={styles.markerBadgeText}>{loc.posts.length}</Text>
                </View>
              )}
            </View>
          </Marker>
        ))}

        {selectedLocation && (
          <Circle
            center={selectedLocation.coordinate}
            radius={Math.max(300, Math.min(3000, clusterThresholdMeters(region.latitudeDelta)))}
            strokeWidth={2}
            strokeColor="rgba(109, 40, 217, 0.9)"
            fillColor="rgba(109, 40, 217, 0.15)"
          />
        )}
      </MapView>

      {/* Bottom Sheet: Area details + posts */}
      {selectedLocation && (
        <View style={styles.sheetContainer}>
          <View style={styles.sheetHeader}>
            <View style={styles.sheetTitleRow}>
              <MaterialCommunityIcons name="map-marker" size={20} color="#6D28D9" />
              <Text style={styles.sheetTitle}>{selectedLocation.name}</Text>
            </View>
            <TouchableOpacity onPress={handleCloseDetails} style={styles.sheetCloseBtn}>
              <MaterialCommunityIcons name="close" size={20} color="#aaa" />
            </TouchableOpacity>
          </View>
          <Text style={styles.sheetSubtitle}>{selectedLocation.description}</Text>

          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.postsRow}>
            {selectedLocation.posts.map((p) => (
              <TouchableOpacity key={p.id} style={styles.postCard} activeOpacity={0.8} onPress={() => handleOpenPost(p.id)}>
                {p.imageUrl ? (
                  <Image source={{ uri: p.imageUrl }} style={styles.postImage} contentFit="cover" />
                ) : p.userImage ? (
                  <Image source={{ uri: p.userImage }} style={styles.postImage} contentFit="cover" />
                ) : (
                  <View style={[styles.postImage, { alignItems: 'center', justifyContent: 'center', backgroundColor: '#0f0f10' }]}>
                    <MaterialCommunityIcons name="account" size={28} color="#6D28D9" />
                  </View>
                )}
                <View style={styles.postMeta}>
                  <Text style={styles.postUser} numberOfLines={1}>{p.user}</Text>
                  {!!p.caption && <Text style={styles.postCaption} numberOfLines={2}>{p.caption}</Text>}
                </View>
              </TouchableOpacity>
            ))}
          </ScrollView>
        </View>
      )}

      {/* Post Detail Modal */}
      <PostDetail
        postId={selectedPostId}
        visible={showPostDetail}
        onClose={() => {
          setShowPostDetail(false);
          setSelectedPostId(null);
        }}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#000',
  },
  controlsContainer: {
    position: 'absolute',
    top: 20,
    right: 16,
    zIndex: 1000,
    flexDirection: 'column',
    gap: 8,
  },
  controlButton: {
    backgroundColor: 'rgba(0, 0, 0, 0.7)',
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: '#333',
  },
  controlText: {
    color: '#fff',
    fontSize: 12,
    fontWeight: '500',
    marginLeft: 6,
  },
  map: {
    flex: 1,
  },
  markerContainer: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  markerShadow: {
    position: 'absolute',
    bottom: -6,
    width: 32,
    height: 8,
    borderRadius: 4,
    backgroundColor: 'rgba(0,0,0,0.35)',
  },
  markerCircle: {
    width: 48,
    height: 48,
    borderRadius: 24,
    borderWidth: 2,
    borderColor: '#6D28D9',
    overflow: 'hidden',
    backgroundColor: '#111',
  },
  markerCircleSelected: {
    width: 64,
    height: 64,
    borderRadius: 32,
  },
  markerCircleActive: {
    borderColor: '#A78BFA',
    shadowColor: '#A78BFA',
    shadowOpacity: 0.6,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 0 },
  },
  markerImage: {
    width: '100%',
    height: '100%',
  },
  markerFallbackUser: {
    width: '100%',
    height: '100%',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#0f0f10',
  },
  markerBadge: {
    position: 'absolute',
    bottom: -6,
    right: -6,
    backgroundColor: '#6D28D9',
    borderRadius: 10,
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderWidth: 1,
    borderColor: '#000',
  },
  markerBadgeText: {
    color: '#fff',
    fontSize: 10,
    fontWeight: '700',
  },
  sheetContainer: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: 'rgba(0,0,0,0.9)',
    paddingHorizontal: 16,
    paddingTop: 12,
    paddingBottom: 24,
    borderTopLeftRadius: 16,
    borderTopRightRadius: 16,
    borderWidth: 1,
    borderColor: '#222',
  },
  sheetHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  sheetTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  sheetTitle: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '600',
    marginLeft: 6,
  },
  sheetCloseBtn: {
    padding: 8,
  },
  sheetSubtitle: {
    color: '#aaa',
    fontSize: 13,
    marginTop: 6,
    marginBottom: 12,
  },
  postsRow: {
    flexDirection: 'row',
    gap: 14,
    paddingRight: 8,
  },
  postCard: {
    width: 220,
    backgroundColor: '#111',
    borderRadius: 12,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: '#222',
  },
  postImage: {
    width: '100%',
    height: 160,
  },
  postMeta: {
    paddingHorizontal: 8,
    paddingVertical: 10,
    gap: 6,
  },
  postUser: {
    color: '#fff',
    fontSize: 14,
    fontWeight: '700',
  },
  postCaption: {
    color: '#888',
    fontSize: 13,
  },
});