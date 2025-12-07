import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Alert,
  ActivityIndicator,
  ScrollView,
  SafeAreaView,
  Platform,
  useWindowDimensions,
} from 'react-native';
import * as DocumentPicker from 'expo-document-picker';
import * as Location from 'expo-location';
import * as FileSystem from 'expo-file-system';
import { doc, getDoc } from 'firebase/firestore';
import { db } from '../config/firebase';
import { useAuth } from '../context/AuthContext';
import { Ionicons } from '@expo/vector-icons';
import { theme } from '../theme/theme';
import { getAuth } from 'firebase/auth';

type Document = {
  name: string;
  url: string;
  uploadedAt: string;
  type: 'npy' | 'other';
  location?: {
    latitude: number;
    longitude: number;
    accuracy?: number;
  };
};

export default function DocumentUploadScreen() {
  const { width, height } = useWindowDimensions();
  const { user } = useAuth();
  const [loading, setLoading] = useState(false);
  const [uploadedFiles, setUploadedFiles] = useState<Document[]>([]);
  const [locationPermission, setLocationPermission] = useState<boolean | null>(null);
  const [location, setLocation] = useState<Location.LocationObject | null>(null);
  const [isPickerActive, setIsPickerActive] = useState(false);

  // Calculate responsive sizes
  const fontSize = {
    xs: Math.max(10, width * 0.025),
    sm: Math.max(12, width * 0.03),
    base: Math.max(14, width * 0.035),
    lg: Math.max(16, width * 0.04),
    xl: Math.max(18, width * 0.045),
    '2xl': Math.max(22, width * 0.055),
  };
  
  const spacing = {
    xs: Math.max(2, width * 0.005),
    sm: Math.max(4, width * 0.01),
    base: Math.max(8, width * 0.02),
    lg: Math.max(16, width * 0.03),
    xl: Math.max(24, width * 0.045),
  };

  const iconSize = {
    small: Math.max(16, width * 0.04),
    medium: Math.max(24, width * 0.06),
    large: Math.max(48, width * 0.12),
  };

  useEffect(() => {
    fetchDocuments();
    requestLocationPermission();
  }, []);

  const requestLocationPermission = async () => {
    try {
      console.log('Requesting location permission...');
      const { status } = await Location.requestForegroundPermissionsAsync();
      const isGranted = status === 'granted';
      setLocationPermission(isGranted);
      
      if (isGranted) {
        console.log('Location permission granted, getting current location');
        getCurrentLocation();
      } else {
        console.log('Location permission denied');
        Alert.alert(
          'Location Access Required',
          'We need access to your location when uploading documents. You can enable this in your app settings.',
          [{ text: 'OK' }]
        );
      }
    } catch (error) {
      console.error('Error requesting location permission:', error);
      setLocationPermission(false);
    }
  };

  const getCurrentLocation = async () => {
    try {
      const currentLocation = await Location.getCurrentPositionAsync({
        accuracy: Location.Accuracy.Balanced
      });
      console.log('Current location obtained:', currentLocation);
      setLocation(currentLocation);
    } catch (error) {
      console.error('Error getting current location:', error);
      Alert.alert('Error', 'Unable to get your current location');
    }
  };

  const fetchDocuments = async () => {
    if (!user) return;

    try {
      const userDocRef = doc(db, 'users', user.uid);
      const userDoc = await getDoc(userDocRef);
      
      if (userDoc.exists() && userDoc.data().documents) {
        setUploadedFiles(userDoc.data().documents);
      }
    } catch (error) {
      console.error('Error fetching documents:', error);
      Alert.alert('Error', 'Failed to fetch documents');
    }
  };

  const pickDocument = async () => {
    // Prevent multiple document pickers from being opened simultaneously
    if (isPickerActive) {
      console.log('Document picker already active, ignoring request');
      return;
    }

    try {
      setIsPickerActive(true);
      console.log('Starting document picker for NPY file...');
      
      // Check location permission and get location if not already available
      if (!location && locationPermission) {
        console.log('Getting current location before document upload');
        await getCurrentLocation();
      } else if (!locationPermission) {
        console.log('Requesting location permission again');
        await requestLocationPermission();
        if (!locationPermission) {
          Alert.alert(
            'Location Required',
            'Location permission is required to upload documents. Would you like to try again?',
            [
              { text: 'Cancel', style: 'cancel' },
              { text: 'Try Again', onPress: requestLocationPermission }
            ]
          );
          setIsPickerActive(false);
          return;
        }
      }
      
      const result = await DocumentPicker.getDocumentAsync({
        type: ['*/*'],
        multiple: false,
      });

      console.log('Document picker result:', result);
      
      if (!result.canceled && result.assets) {
        const asset = result.assets[0];
        console.log('Selected NPY file:', asset.name);
        
        // Check if NPY file has correct extension
        if (!asset.name.toLowerCase().endsWith('.npy')) {
          Alert.alert('Error', 'Please select a valid NPY file with .npy extension');
          setIsPickerActive(false);
          return;
        }
        
        await uploadDocument(asset.uri, asset.name);
      } else {
        console.log('Document selection was canceled');
      }
    } catch (error) {
      console.error('Document picker error:', error);
      Alert.alert('Error', 'Failed to pick NPY file');
    } finally {
      setIsPickerActive(false);
    }
  };

  const uploadDocument = async (uri: string, fileName: string) => {
    if (!user) {
      Alert.alert('Error', 'User not authenticated');
      return;
    }

    try {
      setLoading(true);
      console.log('Starting NPY upload process...');
      
      // Get current location one more time to ensure it's fresh
      let currentLocation = location;
      if (locationPermission && (!location || Date.now() - location.timestamp > 60000)) {
        console.log('Getting fresh location data');
        try {
          currentLocation = await Location.getCurrentPositionAsync({
            accuracy: Location.Accuracy.Balanced
          });
          setLocation(currentLocation);
        } catch (locationError) {
          console.error('Error getting fresh location:', locationError);
        }
      }
      
      // Prepare location data
      const locationData = currentLocation ? {
        latitude: currentLocation.coords.latitude,
        longitude: currentLocation.coords.longitude,
        accuracy: currentLocation.coords.accuracy || undefined,
        timestamp: currentLocation.timestamp
      } : null;
      
      // Create form data for multipart upload
      const formData = new FormData();
      
      // Add the file to form data
      formData.append('file', {
        uri: uri,
        name: fileName,
        type: 'application/octet-stream'
      } as any);
      
      // Add location data if available
      if (locationData) {
        formData.append('latitude', locationData.latitude.toString());
        formData.append('longitude', locationData.longitude.toString());
      }
      
      // Get the current user's token
      const auth = getAuth();
      const token = await auth.currentUser?.getIdToken();
      
      if (!token) {
        throw new Error('Unable to get authentication token');
      }
      
      console.log('Sending NPY file to API endpoint with form data');
      const apiResponse = await fetch('https://episense-backend.onrender.com/upload-npy', {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'multipart/form-data',
        },
        body: formData,
      });

      if (!apiResponse.ok) {
        throw new Error(`API Error: ${apiResponse.status}`);
      }

      const responseData = await apiResponse.json();
      console.log('API response:', responseData);
      
      // Use the file URL from the API response if available, otherwise use a placeholder
      const fileUrl = responseData.fileUrl || 'placeholder_url';
      
      // Add the new document to local state only
      const newDocument: Document = {
        name: fileName,
        url: fileUrl,
        uploadedAt: new Date().toISOString(),
        type: 'npy',
        location: locationData ? {
          latitude: locationData.latitude,
          longitude: locationData.longitude,
          accuracy: locationData.accuracy
        } : undefined
      };

      // Update local state with the new document
      setUploadedFiles(prev => [...prev, newDocument]);
      Alert.alert('Success', 'NPY file processed successfully');
    } catch (error: any) {
      console.error('Upload error:', error);
      Alert.alert('Error', `Failed to process NPY file: ${error.message || 'Unknown error'}`);
    } finally {
      setLoading(false);
    }
  };

  const getFileTypeIcon = (type: string) => {
    if (type === 'npy') {
      return 'analytics-outline';
    }
    return 'document-text-outline';
  };

  return (
    <SafeAreaView style={styles.container}>
      <View style={[styles.header, { 
        paddingTop: Platform.OS === 'ios' ? spacing.lg : spacing.base,
        paddingBottom: spacing.lg 
      }]}>
        <View style={[styles.headerContent, { paddingHorizontal: spacing.base }]}>
          <Text style={[styles.headerTitle, { fontSize: fontSize['2xl'] }]}>Medical Records</Text>
          <View style={[styles.headerIconContainer, { width: width * 0.1, height: width * 0.1 }]}>
            <Ionicons name="medical-outline" size={iconSize.medium} color={theme.colors.accent.teal} />
          </View>
        </View>
      </View>

      <ScrollView 
        style={styles.scrollView}
        contentContainerStyle={{ paddingBottom: Platform.OS === 'ios' ? height * 0.1 : height * 0.08 }}
      >
        <View style={[styles.uploadSection, { padding: spacing.base }]}>
          <View style={[styles.uploadCard, { padding: spacing.xl }]}>
            <Ionicons name="analytics-outline" size={iconSize.large} color={theme.colors.accent.teal} />
            <Text style={[styles.uploadTitle, { 
              fontSize: fontSize.xl,
              marginTop: spacing.base,
              marginBottom: spacing.sm 
            }]}>
              Upload NPY Files
            </Text>
            <Text style={[styles.uploadDescription, { 
              fontSize: fontSize.base,
              marginBottom: spacing.xl 
            }]}>
              Select your medical records in NPY format for processing
            </Text>
            
            <TouchableOpacity 
              style={[
                styles.uploadButton, 
                { padding: spacing.base },
                (loading || isPickerActive) && styles.uploadButtonDisabled
              ]}
              onPress={pickDocument}
              disabled={loading || isPickerActive}
            >
              <Ionicons name="cloud-upload-outline" size={iconSize.medium} color={theme.colors.white} />
              <Text style={[styles.uploadButtonText, { 
                fontSize: fontSize.base,
                marginLeft: spacing.sm 
              }]}>
                {loading ? 'Processing...' : isPickerActive ? 'Selecting...' : 'Upload NPY File'}
              </Text>
            </TouchableOpacity>
          </View>
        </View>

        {loading && (
          <View style={[styles.loadingContainer, { padding: spacing.base }]}>
            <ActivityIndicator size={width > 600 ? 'large' : 'small'} color={theme.colors.accent.teal} />
            <Text style={[styles.loadingText, { 
              marginTop: spacing.sm,
              fontSize: fontSize.base 
            }]}>
              Processing your NPY file...
            </Text>
          </View>
        )}

        <View style={[styles.filesContainer, { padding: spacing.base }]}>
          <View style={[styles.sectionHeader, { marginBottom: spacing.base }]}>
            <Text style={[styles.sectionTitle, { fontSize: fontSize.xl }]}>Processed Records</Text>
            <Ionicons name="folder-outline" size={iconSize.small} color={theme.colors.accent.teal} />
          </View>
          {uploadedFiles.length === 0 ? (
            <View style={[styles.emptyState, { padding: spacing.xl }]}>
              <Ionicons name="analytics-outline" size={iconSize.large} color={theme.colors.accent.teal} />
              <Text style={[styles.emptyStateText, { 
                marginTop: spacing.base,
                fontSize: fontSize.base 
              }]}>
                No NPY files processed yet
              </Text>
            </View>
          ) : (
            uploadedFiles.map((file, index) => (
              <View key={index} style={[styles.fileItem, { 
                padding: spacing.base,
                marginBottom: spacing.base 
              }]}>
                <View style={[styles.fileInfo, { marginRight: spacing.base }]}>
                  <View style={[styles.fileHeader, { marginBottom: spacing.xs }]}>
                    <View style={[
                      styles.fileIconContainer, 
                      { 
                        backgroundColor: theme.colors.accent.teal + '20',
                        width: width * 0.08,
                        height: width * 0.08,
                        marginRight: spacing.sm
                      }
                    ]}>
                      <Ionicons 
                        name={getFileTypeIcon(file.type)} 
                        size={iconSize.small} 
                        color={theme.colors.accent.teal} 
                      />
                    </View>
                    <Text style={[styles.fileName, { fontSize: fontSize.base }]} numberOfLines={1}>
                      {file.name}
                    </Text>
                    <View style={[styles.fileTypeTag, { 
                      paddingHorizontal: spacing.sm,
                      paddingVertical: spacing.xs,
                      marginLeft: spacing.sm 
                    }]}>
                      <Text style={[styles.fileTypeText, { 
                        fontSize: fontSize.xs,
                      }]}>
                        NPY
                      </Text>
                    </View>
                  </View>
                  <Text style={[styles.uploadDate, { fontSize: fontSize.sm }]}>
                    Processed on {new Date(file.uploadedAt).toLocaleDateString('en-US', { month: '2-digit', day: '2-digit', year: 'numeric' })}
                  </Text>
                </View>
                <TouchableOpacity 
                  onPress={() => window.open(file.url, '_blank')}
                  style={[
                    styles.viewButton, 
                    { 
                      backgroundColor: theme.colors.accent.teal,
                      paddingHorizontal: spacing.base,
                      paddingVertical: spacing.sm
                    }
                  ]}
                >
                  <Text style={[styles.viewButtonText, { fontSize: fontSize.sm }]}>View</Text>
                </TouchableOpacity>
              </View>
            ))
          )}
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: theme.colors.background.secondary,
  },
  scrollView: {
    flex: 1,
  },
  header: {
    backgroundColor: theme.colors.background.primary,
    borderBottomWidth: 1,
    borderBottomColor: theme.colors.gray[200],
    ...theme.shadows.sm,
  },
  headerContent: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  headerTitle: {
    fontWeight: theme.typography.fontWeight.bold,
    color: theme.colors.text.primary,
  },
  headerIconContainer: {
    borderRadius: theme.borderRadius.full,
    backgroundColor: theme.colors.accent.teal + '20',
    justifyContent: 'center',
    alignItems: 'center',
  },
  uploadSection: {
    // Padding is applied inline
  },
  uploadCard: {
    backgroundColor: theme.colors.background.primary,
    borderRadius: theme.borderRadius.lg,
    alignItems: 'center',
    ...theme.shadows.base,
  },
  uploadTitle: {
    fontWeight: theme.typography.fontWeight.bold,
    color: theme.colors.text.primary,
  },
  uploadDescription: {
    color: theme.colors.text.secondary,
    textAlign: 'center',
  },
  uploadButton: {
    backgroundColor: theme.colors.accent.teal,
    borderRadius: theme.borderRadius.lg,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    width: '100%',
    ...theme.shadows.base,
  },
  uploadButtonDisabled: {
    opacity: 0.7,
  },
  uploadButtonText: {
    color: theme.colors.white,
    fontWeight: theme.typography.fontWeight.semibold,
  },
  loadingContainer: {
    alignItems: 'center',
  },
  loadingText: {
    color: theme.colors.text.secondary,
  },
  filesContainer: {
    // Padding is applied inline
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  sectionTitle: {
    fontWeight: theme.typography.fontWeight.bold,
    color: theme.colors.text.primary,
  },
  emptyState: {
    alignItems: 'center',
  },
  emptyStateText: {
    color: theme.colors.text.secondary,
  },
  fileItem: {
    backgroundColor: theme.colors.background.primary,
    borderRadius: theme.borderRadius.lg,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    ...theme.shadows.sm,
  },
  fileInfo: {
    flex: 1,
  },
  fileHeader: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  fileIconContainer: {
    borderRadius: theme.borderRadius.base,
    justifyContent: 'center',
    alignItems: 'center',
  },
  fileName: {
    color: theme.colors.text.primary,
    flex: 1,
  },
  fileTypeTag: {
    backgroundColor: theme.colors.accent.teal + '20',
    borderRadius: theme.borderRadius.sm,
  },
  fileTypeText: {
    color: theme.colors.accent.teal,
    fontWeight: theme.typography.fontWeight.semibold,
  },
  uploadDate: {
    color: theme.colors.text.secondary,
  },
  viewButton: {
    borderRadius: theme.borderRadius.base,
  },
  viewButtonText: {
    color: theme.colors.white,
    fontWeight: theme.typography.fontWeight.semibold,
  },
}); 