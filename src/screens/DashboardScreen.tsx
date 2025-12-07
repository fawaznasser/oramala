import React, { useState, useEffect, useRef } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  ActivityIndicator,
  SafeAreaView,
  TouchableOpacity,
  Alert,
  Vibration,
  Platform,
  useWindowDimensions,
} from 'react-native';
import * as FileSystem from 'expo-file-system';
import * as Location from 'expo-location';
import { Audio } from 'expo-av';
import { useAuth } from '../context/AuthContext';
import { doc, getDoc } from 'firebase/firestore';
import { db } from '../config/firebase';
import { getDatabase, ref, onValue } from 'firebase/database';
import { getAuth } from 'firebase/auth';
import { Ionicons } from '@expo/vector-icons';
import { theme } from '../theme/theme';
import * as Notifications from 'expo-notifications';

type UserData = {
  personalInfo: {
    name: string;
    email: string;
    phone: string;
    createdAt: string;
  };
};

type StatusData = {
  status: string;
  lastUpdated: string;
};

interface Window {
  alertOscillator?: any;
  alertAudioContext?: any;
}

declare global {
  interface Window {
    alertOscillator?: any;
    alertAudioContext?: any;
    webkitAudioContext?: any;
  }
}

export default function DashboardScreen() {
  const { width, height } = useWindowDimensions();
  const { user } = useAuth();
  const auth = getAuth();
  const [userData, setUserData] = useState<UserData | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isSendingAlert, setIsSendingAlert] = useState(false);
  const [statusData, setStatusData] = useState<StatusData | null>(null);
  const [cooldownTime, setCooldownTime] = useState(0);
  const [isAlerting, setIsAlerting] = useState(false);
  const [location, setLocation] = useState<Location.LocationObject | null>(null);
  
  const vibrationTimerRef = useRef<NodeJS.Timeout | null>(null);
  const soundIntervalRef = useRef<NodeJS.Timeout | null>(null);
  const alertTimeoutRef = useRef<NodeJS.Timeout | null>(null);
  const soundRef = useRef<Audio.Sound | null>(null);
  
  // Previous status to detect changes
  const prevStatusRef = useRef<string | undefined>();

  // Calculate responsive sizes
  const fontSize = {
    sm: Math.max(12, width * 0.03),
    base: Math.max(14, width * 0.035),
    lg: Math.max(16, width * 0.04),
    xl: Math.max(18, width * 0.045),
    '2xl': Math.max(22, width * 0.055),
    '3xl': Math.max(28, width * 0.07),
  };
  
  const spacing = {
    xs: Math.max(4, width * 0.01),
    sm: Math.max(8, width * 0.02),
    base: Math.max(12, width * 0.03),
    lg: Math.max(16, width * 0.04),
    xl: Math.max(24, width * 0.06),
  };

  const iconSize = {
    small: Math.max(16, width * 0.04),
    medium: Math.max(24, width * 0.06),
    large: Math.max(32, width * 0.08),
    xlarge: Math.max(64, width * 0.16),
  };

  // Calculate alert button size based on screen width
  const alertButtonSize = Math.min(width * 0.6, 250);
  const alertButtonRadius = alertButtonSize / 2;
  const cooldownBadgeSize = Math.min(width * 0.2, 80);

  useEffect(() => {
    const fetchUserData = async () => {
      if (user) {
        try {
          const userDoc = await getDoc(doc(db, 'users', user.uid));
          if (userDoc.exists()) {
            setUserData(userDoc.data() as UserData);
          }
        } catch (error) {
          console.error('Error fetching user data:', error);
        } finally {
          setIsLoading(false);
        }
      }
    };

    fetchUserData();
  }, [user]);

  useEffect(() => {
    if (user) {
      const database = getDatabase();
      const statusRef = ref(database, `status/${user.uid}`);

      // Set up real-time listener
      const unsubscribe = onValue(statusRef, (snapshot) => {
        const data = snapshot.val();
        if (data) {
          setStatusData({
            status: data.status,
            lastUpdated: data.updatedAt
          });
        } else {
          console.log('No data found for user');
        }
      }, (error) => {
        console.error('Error reading from Realtime Database:', error);
      });

      // Cleanup listener on unmount
      return () => {
        console.log('Cleaning up realtime listener');
        unsubscribe();
      };
    }
  }, [user]);

  useEffect(() => {
    // Set up audio
    const setupAudio = async () => {
      try {
        console.log('Setting up audio...');
        
        // Using more permissive audio mode settings
        await Audio.setAudioModeAsync({
          allowsRecordingIOS: false,
          staysActiveInBackground: true,
          interruptionModeIOS: 1, // Audio.INTERRUPTION_MODE_IOS_DO_NOT_MIX
          playsInSilentModeIOS: true,
          shouldDuckAndroid: true,
          interruptionModeAndroid: 1, // Audio.INTERRUPTION_MODE_ANDROID_DO_NOT_MIX
          playThroughEarpieceAndroid: false
        });
        
        // Try to load local sound first
        try {
          const { sound } = await Audio.Sound.createAsync(
            require('../../assets/alarm.mp3'),
            { shouldPlay: false, isLooping: true, volume: 1.0 }
          );
          soundRef.current = sound;
          console.log('Local alarm sound loaded successfully');
        } catch (localError) {
          console.log('Failed to load local sound, trying online sources:', localError);
          
          // Try online sound sources
          const soundUrls = [
            'https://assets.mixkit.co/active_storage/sfx/212/212-preview.mp3',
            'https://www.soundjay.com/buttons/sounds/beep-08b.mp3',
            'https://www.soundjay.com/mechanical/sounds/alarm-buzzer-1.mp3'
          ];
          
          for (const url of soundUrls) {
            try {
              console.log(`Trying to load sound from ${url}`);
              const { sound } = await Audio.Sound.createAsync(
                { uri: url },
                { shouldPlay: false, isLooping: true, volume: 1.0 }
              );
              
              soundRef.current = sound;
              console.log('Online sound loaded successfully');
              break;
            } catch (urlError) {
              console.log(`Failed to load sound from ${url}:`, urlError);
            }
          }
        }
      } catch (error) {
        console.error('Error in audio setup:', error);
      }
    };
    
    setupAudio();

    // Cleanup timers and sound when component unmounts
    return () => {
      console.log('Component unmounting, cleaning up all resources');
      
      // Make sure to call stopAlert to clear all timers and sounds
      stopAlert();
      
      // Extra safety measures to ensure complete cleanup
      if (soundRef.current) {
        try {
          const cleanupSound = async () => {
            try {
              await soundRef.current?.stopAsync();
            } catch (e) {}
            try {
              await soundRef.current?.unloadAsync();
            } catch (e) {}
            soundRef.current = null;
          };
          cleanupSound();
        } catch (e) {
          console.error('Error cleaning up sound:', e);
        }
      }
    };
  }, []);

  useEffect(() => {
    let timer: NodeJS.Timeout;
    if (cooldownTime > 0) {
      timer = setInterval(() => {
        setCooldownTime(time => time - 1);
      }, 1000);
    }
    return () => {
      if (timer) clearInterval(timer);
    };
  }, [cooldownTime]);

  useEffect(() => {
    // Check if status changed to abnormal and play alert
    if (statusData?.status === 'abnormal' && prevStatusRef.current !== 'abnormal') {
      startAlert('Status Alert', 'Abnormal status detected!');
    }
    
    // Update previous status
    prevStatusRef.current = statusData?.status;
  }, [statusData]);

  useEffect(() => {
    // Set up notifications
    const setupNotifications = async () => {
      try {
        // Request permissions to show notifications
        const { status } = await Notifications.requestPermissionsAsync();
        if (status !== 'granted') {
          console.log('Notification permissions not granted');
        } else {
          console.log('Notification permissions granted');
          
          // Configure notifications to play sound even when app is in foreground
          await Notifications.setNotificationHandler({
            handleNotification: async () => ({
              shouldShowAlert: true,
              shouldPlaySound: true,
              shouldSetBadge: false,
            }),
          });
        }
      } catch (error) {
        console.error('Error setting up notifications:', error);
      }
    };
    
    setupNotifications();
  }, []);

  useEffect(() => {
    // Request location permission and get location
    const getLocationPermission = async () => {
      try {
        const { status } = await Location.requestForegroundPermissionsAsync();
        if (status !== 'granted') {
          console.log('Location permission denied');
          return;
        }

        const currentLocation = await Location.getCurrentPositionAsync({
          accuracy: Location.Accuracy.Balanced
        });
        setLocation(currentLocation);
        console.log('Location obtained:', currentLocation.coords);
      } catch (error) {
        console.error('Error getting location:', error);
      }
    };

    getLocationPermission();
  }, []);

  const playSystemSound = async (title: string, message: string) => {
    try {
      // Schedule a local notification which will play a sound
      await Notifications.scheduleNotificationAsync({
        content: {
          title: title,
          body: message,
          sound: true, // Use system default notification sound
        },
        trigger: null, // Immediate notification
      });
      console.log('System notification sound played');
    } catch (error) {
      console.error('Error playing system sound:', error);
    }
  };

  const startAlert = async (title: string = 'Alert', message: string = 'Emergency alert triggered!') => {
    // Stop any ongoing alert first
    await stopAlert();
    
    console.log(`Starting alert: ${title} - ${message}`);
    setIsAlerting(true);
    
    // Start vibration pattern
    const pattern = Platform.OS === 'android' 
      ? [0, 500, 500] // Android requires a 0 at the beginning
      : [500, 500];
      
    // On some devices, the continuous vibration might not work properly
    // So we'll use both approaches: continuous vibration and interval-based
    Vibration.vibrate(pattern, true); // true for repeat
    
    // Also set up an interval to restart vibration every 2 seconds as a backup
    const vibrationInterval = setInterval(() => {
      // Check if we're still alerting before vibrating again
      if (isAlerting) {
        Vibration.cancel(); // Cancel any ongoing vibration
        Vibration.vibrate(pattern, false); // Single vibration pattern
      } else {
        // If no longer alerting, clear this interval
        clearInterval(vibrationInterval);
      }
    }, 2000);
    
    // Store this interval for cleanup
    vibrationTimerRef.current = vibrationInterval;
    
    console.log('Vibration started with pattern and backup interval');
    
    // Play notification sound immediately for OS alert
    await playSystemSound(title, message);
    
    // Play actual alert sound (looping) if available
    try {
      if (soundRef.current) {
        await soundRef.current.setIsLoopingAsync(true);
        await soundRef.current.setVolumeAsync(1.0);
        
        // Store the start time to ensure we don't exceed 60 seconds
        const startTime = Date.now();
        
        // Add a forced stop check that runs every 5 seconds to ensure
        // we never play longer than 60 seconds
        const checkInterval = setInterval(() => {
          const elapsedMs = Date.now() - startTime;
          console.log(`Alert running for ${Math.round(elapsedMs/1000)} seconds`);
          
          if (elapsedMs >= 60000) {
            console.log('Force stopping alert - maximum time reached');
            clearInterval(checkInterval);
            // Force cancel vibration here as well
            Vibration.cancel();
            console.log('Vibration forcibly cancelled');
            stopAlert();
          }
        }, 5000);
        
        // Store the interval so we can clean it up
        soundIntervalRef.current = checkInterval;
        
        // Start playing the sound
        await soundRef.current.playAsync();
        console.log('Alert sound started playing in loop');
      } else {
        // If no sound is loaded, use system notifications at intervals
        soundIntervalRef.current = setInterval(async () => {
          await playSystemSound(title, message);
        }, 3000); // Play notification every 3 seconds
      }
    } catch (error) {
      console.error('Error playing alert sound:', error);
      // Fallback to periodic system notifications
      soundIntervalRef.current = setInterval(async () => {
        await playSystemSound(title, message);
      }, 3000);
    }
    
    // Show alert dialog
    Alert.alert(
      title,
      message,
      [
        { 
          text: "Stop Alert", 
          onPress: () => {
            console.log("Stop Alert button pressed");
            stopAlert();
          }, 
          style: 'destructive' 
        },
        {
          text: "OK",
          onPress: () => console.log("Alert acknowledged")
        }
      ],
      { cancelable: false } // Prevent dismissing by tapping outside
    );
    
    // Set alert to stop after exactly 1 minute
    if (alertTimeoutRef.current) {
      clearTimeout(alertTimeoutRef.current);
      alertTimeoutRef.current = null;
    }
    
    alertTimeoutRef.current = setTimeout(() => {
      console.log('Auto-stopping alert after 1 minute timeout');
      stopAlert();
    }, 60000); // 60 seconds = 1 minute
    
    console.log('Alert timeout set, will auto-stop in 60 seconds');
  };

  const stopAlert = async () => {
    console.log('Stopping all alerts');
    
    // Set the alerting state to false immediately
    setIsAlerting(false);
    
    // Clear all timers immediately
    if (vibrationTimerRef.current) {
      clearInterval(vibrationTimerRef.current);
      vibrationTimerRef.current = null;
    }
    
    if (soundIntervalRef.current) {
      clearInterval(soundIntervalRef.current);
      soundIntervalRef.current = null;
    }
    
    if (alertTimeoutRef.current) {
      clearTimeout(alertTimeoutRef.current);
      alertTimeoutRef.current = null;
    }
    
    // Stop vibration immediately with multiple calls for reliability
    try {
      Vibration.cancel();
      // Some devices need multiple cancel calls
      setTimeout(() => Vibration.cancel(), 100);
      setTimeout(() => Vibration.cancel(), 500);
      console.log('Vibration stop requested multiple times');
    } catch (e) {
      console.error('Error stopping vibration:', e);
    }
    
    // Stop sound - add redundancy to ensure it stops
    try {
      if (soundRef.current) {
        // Try multiple approaches to definitely stop the sound
        try {
          await soundRef.current.setIsLoopingAsync(false);
        } catch (e) {
          console.log('Failed to stop looping, continuing with stop');
        }
        
        try {
          await soundRef.current.setVolumeAsync(0);
        } catch (e) {
          console.log('Failed to set volume to 0, continuing with stop');
        }
        
        // Try to stop the sound completely
        try {
          await soundRef.current.stopAsync();
          console.log('Sound stopped successfully');
        } catch (e) {
          console.log('Failed with stopAsync, trying unloadAsync');
          try {
            await soundRef.current.unloadAsync();
            console.log('Sound unloaded successfully');
          } catch (finalError) {
            console.error('All attempts to stop sound failed:', finalError);
          }
        }
      }
    } catch (error) {
      console.error('Error stopping sound:', error);
    }
    
    console.log('All alerts stopped');
  };

  const handleAlertPress = async () => {
    try {
      setIsSendingAlert(true);
      
      // Start manual alert with different title/message
      startAlert('Manual Alert', 'Emergency alert manually triggered!');
      
      console.log('Getting auth token...');
      
      // Get the current user's ID token
      const token = await auth.currentUser?.getIdToken(true);
      if (!token) {
        throw new Error('No authentication token available');
      }

      // Get current location if not already available
      let currentLocation = location;
      if (!currentLocation) {
        try {
          console.log('Getting current location for alert...');
          currentLocation = await Location.getCurrentPositionAsync({
            accuracy: Location.Accuracy.Balanced
          });
          setLocation(currentLocation);
        } catch (locationError) {
          console.log('Could not get location for alert:', locationError);
        }
      }

      console.log('Sending alert to server...');
      const requestBody = {
        flag: true,
        timestamp: new Date().toISOString(),
        userId: user?.uid,
        latitude: currentLocation?.coords.latitude,
        longitude: currentLocation?.coords.longitude
      };
      
      console.log('Request body:', requestBody);

      const response = await fetch('https://episense-backend.onrender.com/boolean-check', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Accept': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify(requestBody),
      });

      console.log('Response status:', response.status);
      const responseText = await response.text();
      console.log('Response body:', responseText);

      if (!response.ok) {
        throw new Error(`Failed to send alert: ${response.status} ${responseText}`);
      }

      Alert.alert('Success', 'Alert has been sent successfully');
      setCooldownTime(30); // Start 30 second cooldown
    } catch (error: any) {
      console.error('Error details:', {
        message: error?.message || 'Unknown error',
        stack: error?.stack || 'No stack trace'
      });
      
      // Check if token expired and try to refresh
      if (error?.message?.includes('401') || error?.message?.includes('403')) {
        Alert.alert('Authentication Error', 'Please try again. Your session may have expired.');
      } else {
        Alert.alert('Error', `Failed to send alert. ${error?.message || 'Please try again.'}`);
      }
    } finally {
      setIsSendingAlert(false);
    }
  };

  if (isLoading) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color={theme.colors.accent.teal} />
      </View>
    );
  }

  const getStatusColor = (status: string | undefined) => {
    switch (status?.toLowerCase()) {
      case 'normal':
        return theme.colors.success;
      case 'abnormal':
        return '#FFE5E5'; // Light red background
      case 'warning':
        return theme.colors.warning;
      case 'danger':
        return theme.colors.danger;
      default:
        return theme.colors.gray[400];
    }
  };

  const getStatusTextColor = (status: string | undefined) => {
    switch (status?.toLowerCase()) {
      case 'normal':
        return theme.colors.success;
      case 'abnormal':
        return '#FF4444'; // Darker red for text
      case 'warning':
        return theme.colors.warning;
      case 'danger':
        return theme.colors.danger;
      default:
        return theme.colors.gray[600];
    }
  };

  return (
    <SafeAreaView style={styles.container}>
      <ScrollView 
        style={styles.scrollView}
        contentContainerStyle={{ 
          paddingBottom: Platform.OS === 'ios' ? height * 0.05 : height * 0.03 
        }}
      >
        <View style={[styles.header, { padding: spacing.xl }]}>
          <View style={styles.headerContent}>
            <View style={styles.headerTextContainer}>
              <Text style={[styles.headerTitle, { 
                fontSize: fontSize['2xl'],
                marginBottom: spacing.xs 
              }]}>
                Welcome Back
              </Text>
              <Text style={[styles.headerSubtitle, { fontSize: fontSize.base }]}>
                {userData?.personalInfo.name}
              </Text>
            </View>
            <View style={[styles.headerIconContainer, { 
              width: width * 0.12,
              height: width * 0.12,
            }]}>
              <Ionicons 
                name="medical-outline" 
                size={iconSize.large} 
                color={theme.colors.accent.teal} 
              />
            </View>
          </View>
        </View>

        <View style={[styles.statusCard, { 
          margin: spacing.base,
          padding: spacing.lg
        }]}>
          <View style={[styles.statusHeader, { marginBottom: spacing.base }]}>
            <Ionicons 
              name="heart-outline" 
              size={iconSize.medium} 
              color={theme.colors.accent.teal} 
            />
            <Text style={[styles.statusTitle, { 
              fontSize: fontSize.lg,
              marginLeft: spacing.sm
            }]}>
              Patient Status
            </Text>
          </View>
          <View style={[styles.statusContent, { gap: spacing.base }]}>
            <View style={styles.statusIndicator}>
              <View 
                style={[
                  styles.statusDot, 
                  { 
                    backgroundColor: getStatusColor(statusData?.status),
                    width: width * 0.03,
                    height: width * 0.03,
                    marginRight: spacing.sm
                  }
                ]} 
              />
              <Text style={[
                styles.statusText,
                { 
                  color: getStatusTextColor(statusData?.status),
                  fontSize: fontSize.base
                }
              ]}>
                {statusData?.status || 'Loading...'}
              </Text>
            </View>
            {statusData?.lastUpdated && (
              <Text style={[styles.lastUpdatedText, { 
                fontSize: fontSize.sm,
                marginTop: spacing.xs
              }]}>
                Last updated: {new Date(statusData.lastUpdated).toLocaleString('en-US', { month: '2-digit', day: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' })}
              </Text>
            )}
          </View>
        </View>

        <View style={[styles.centerContainer, { 
          paddingVertical: height * 0.05,
          // Set a min height based on screen height to keep it centered
          minHeight: height * 0.5
        }]}>
          <TouchableOpacity 
            style={[
              styles.alertFAB,
              {
                width: alertButtonSize,
                height: alertButtonSize,
                borderRadius: alertButtonRadius,
              },
              (cooldownTime > 0 || isSendingAlert) && styles.alertButtonDisabled
            ]}
            onPress={handleAlertPress}
            disabled={cooldownTime > 0 || isSendingAlert}
          >
            {isSendingAlert ? (
              <ActivityIndicator 
                size={width > 600 ? 'large' : 'small'} 
                color={theme.colors.white} 
              />
            ) : (
              <>
                <Ionicons 
                  name="alert-circle-outline" 
                  size={iconSize.xlarge} 
                  color={theme.colors.white} 
                />
                <Text style={[styles.alertText, { 
                  fontSize: fontSize['3xl'],
                  marginTop: spacing.base,
                  paddingHorizontal: spacing.lg
                }]}>
                  {cooldownTime > 0 ? `Wait ${cooldownTime}s` : 'Send Alert'}
                </Text>
                {cooldownTime > 0 && (
                  <View style={[styles.cooldownBadge, {
                    top: -cooldownBadgeSize * 0.25,
                    right: -cooldownBadgeSize * 0.25,
                    width: cooldownBadgeSize,
                    height: cooldownBadgeSize,
                    borderRadius: cooldownBadgeSize / 2,
                  }]}>
                    <Text style={[styles.cooldownText, { fontSize: fontSize['2xl'] }]}>
                      {cooldownTime}
                    </Text>
                  </View>
                )}
              </>
            )}
          </TouchableOpacity>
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
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  header: {
    backgroundColor: theme.colors.background.primary,
    borderBottomLeftRadius: theme.borderRadius.xl,
    borderBottomRightRadius: theme.borderRadius.xl,
    ...theme.shadows.base,
  },
  headerContent: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  headerTextContainer: {
    flex: 1,
  },
  headerTitle: {
    fontWeight: theme.typography.fontWeight.bold,
    color: theme.colors.text.primary,
  },
  headerSubtitle: {
    color: theme.colors.text.secondary,
  },
  headerIconContainer: {
    borderRadius: theme.borderRadius.full,
    backgroundColor: theme.colors.accent.teal + '20',
    justifyContent: 'center',
    alignItems: 'center',
  },
  statusCard: {
    backgroundColor: theme.colors.background.primary,
    borderRadius: theme.borderRadius.lg,
    ...theme.shadows.base,
  },
  statusHeader: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  statusTitle: {
    fontWeight: theme.typography.fontWeight.bold,
    color: theme.colors.text.primary,
  },
  statusContent: {
    // Gap is applied inline
  },
  statusIndicator: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  statusDot: {
    borderRadius: theme.borderRadius.full,
  },
  statusText: {
    fontWeight: theme.typography.fontWeight.medium,
  },
  centerContainer: {
    alignItems: 'center',
    justifyContent: 'center',
    flex: 1,
  },
  alertFAB: {
    backgroundColor: theme.colors.danger,
    justifyContent: 'center',
    alignItems: 'center',
    ...theme.shadows.lg,
    elevation: 8,
  },
  alertText: {
    color: theme.colors.white,
    fontWeight: theme.typography.fontWeight.bold,
    textAlign: 'center',
  },
  alertButtonDisabled: {
    backgroundColor: theme.colors.gray[400],
    opacity: 0.7,
  },
  cooldownBadge: {
    position: 'absolute',
    backgroundColor: theme.colors.gray[800],
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 3,
    borderColor: theme.colors.white,
    ...theme.shadows.base,
  },
  cooldownText: {
    color: theme.colors.white,
    fontWeight: theme.typography.fontWeight.bold,
  },
  lastUpdatedText: {
    color: theme.colors.text.secondary,
  },
}); 