import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Alert,
  ActivityIndicator,
  Modal,
  TextInput,
  SafeAreaView,
  Platform,
  useWindowDimensions,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useAuth } from '../context/AuthContext';
import { doc, getDoc, updateDoc, arrayUnion } from 'firebase/firestore';
import { db, auth } from '../config/firebase';
import { theme } from '../theme/theme';

type Guardian = {
  name: string;
  phone: string;
};

type UserData = {
  personalInfo: {
    name: string;
    email: string;
    phone: string;
    createdAt: string;
  };
  guardianInfo: {
    name: string;
    phone: string;
  };
  additionalGuardians?: Guardian[];
  settings?: {
    eegDataSharingConsent?: boolean;
  };
};

export default function ProfileScreen() {
  const { width, height } = useWindowDimensions();
  const { user } = useAuth();
  const [loading, setLoading] = useState(false);
  const [userData, setUserData] = useState<UserData | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isAddGuardianModalVisible, setIsAddGuardianModalVisible] = useState(false);
  const [isEditProfileModalVisible, setIsEditProfileModalVisible] = useState(false);
  const [isManageGuardiansModalVisible, setIsManageGuardiansModalVisible] = useState(false);
  const [isPrivacyModalVisible, setIsPrivacyModalVisible] = useState(false);
  const [newGuardian, setNewGuardian] = useState<Guardian>({
    name: '',
    phone: '',
  });
  const [editedProfile, setEditedProfile] = useState({
    name: '',
    phone: '',
  });
  const [eegDataSharingConsent, setEegDataSharingConsent] = useState(false);

  // Calculate responsive sizes
  const fontSize = {
    small: Math.max(12, width * 0.03),
    medium: Math.max(14, width * 0.035),
    large: Math.max(16, width * 0.04),
    xlarge: Math.max(20, width * 0.05),
  };
  
  const spacing = {
    small: Math.max(4, width * 0.01),
    medium: Math.max(8, width * 0.02),
    large: Math.max(16, width * 0.03),
    xlarge: Math.max(24, width * 0.05),
  };

  useEffect(() => {
    const fetchUserData = async () => {
      if (user) {
        try {
          const userDoc = await getDoc(doc(db, 'users', user.uid));
          if (userDoc.exists()) {
            const data = userDoc.data() as UserData;
            setUserData(data);
            setEegDataSharingConsent(data.settings?.eegDataSharingConsent || false);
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

  const handleAddGuardian = async () => {
    if (!newGuardian.name.trim() || !newGuardian.phone.trim()) {
      Alert.alert('Error', 'Please fill in all fields');
      return;
    }

    if (!newGuardian.phone.startsWith('+')) {
      Alert.alert('Error', 'Phone number must include a country code (e.g., +1)');
      return;
    }

    if (!user) return;

    try {
      setLoading(true);
      const userRef = doc(db, 'users', user.uid);
      
      await updateDoc(userRef, {
        additionalGuardians: arrayUnion(newGuardian)
      });

      setUserData(prev => ({
        ...prev!,
        additionalGuardians: [...(prev?.additionalGuardians || []), newGuardian]
      }));

      setNewGuardian({ name: '', phone: '' });
      setIsAddGuardianModalVisible(false);
      Alert.alert('Success', 'Guardian added successfully');
    } catch (error) {
      console.error('Error adding guardian:', error);
      Alert.alert('Error', 'Failed to add guardian');
    } finally {
      setLoading(false);
    }
  };

  const handleEditProfile = () => {
    if (!userData) return;
    
    setEditedProfile({
      name: userData.personalInfo.name || '',
      phone: userData.personalInfo.phone || '',
    });
    setIsEditProfileModalVisible(true);
  };

  const handleManageGuardians = () => {
    setIsManageGuardiansModalVisible(true);
  };

  const handleUpdateProfile = async () => {
    if (!user) return;
    if (!editedProfile.name.trim()) {
      Alert.alert('Error', 'Name cannot be empty');
      return;
    }

    if (editedProfile.phone.trim() && !editedProfile.phone.startsWith('+')) {
      Alert.alert('Error', 'Phone number must include a country code (e.g., +1)');
      return;
    }

    try {
      setLoading(true);
      const userRef = doc(db, 'users', user.uid);
      
      await updateDoc(userRef, {
        'personalInfo.name': editedProfile.name,
        'personalInfo.phone': editedProfile.phone,
      });

      setUserData(prev => ({
        ...prev!,
        personalInfo: {
          ...prev!.personalInfo,
          name: editedProfile.name,
          phone: editedProfile.phone,
        }
      }));

      setIsEditProfileModalVisible(false);
      Alert.alert('Success', 'Profile updated successfully');
    } catch (error) {
      console.error('Error updating profile:', error);
      Alert.alert('Error', 'Failed to update profile');
    } finally {
      setLoading(false);
    }
  };

  const handleRemoveGuardian = async (index: number) => {
    if (!user || !userData?.additionalGuardians) return;

    Alert.alert(
      'Remove Guardian',
      'Are you sure you want to remove this guardian?',
      [
        {
          text: 'Cancel',
          style: 'cancel',
        },
        {
          text: 'Remove',
          onPress: async () => {
            try {
              setLoading(true);
              const updatedGuardians = [...(userData.additionalGuardians || [])];
              updatedGuardians.splice(index, 1);

              const userRef = doc(db, 'users', user.uid);
              await updateDoc(userRef, {
                additionalGuardians: updatedGuardians
              });

              setUserData(prev => ({
                ...prev!,
                additionalGuardians: updatedGuardians
              }));

              Alert.alert('Success', 'Guardian removed successfully');
            } catch (error) {
              console.error('Error removing guardian:', error);
              Alert.alert('Error', 'Failed to remove guardian');
            } finally {
              setLoading(false);
            }
          },
          style: 'destructive',
        },
      ]
    );
  };

  const handleSwitchGuardian = async (index: number) => {
    if (!user || !userData || !userData.additionalGuardians || index >= userData.additionalGuardians.length) {
      Alert.alert('Error', 'Invalid guardian selection');
      return;
    }

    const guardianToSwitch = userData.additionalGuardians[index];
    
    Alert.alert(
      'Switch Primary Guardian',
      `Are you sure you want to make ${guardianToSwitch.name} your primary guardian?`,
      [
        {
          text: 'Cancel',
          style: 'cancel',
        },
        {
          text: 'Switch',
          onPress: async () => {
            try {
              setLoading(true);
              const userRef = doc(db, 'users', user.uid);
              const additionalGuardians = [...(userData.additionalGuardians || [])];
              const newPrimary = additionalGuardians[index];
              
              additionalGuardians.splice(index, 1);
              
              if (userData.guardianInfo) {
                additionalGuardians.push({
                  name: userData.guardianInfo.name,
                  phone: userData.guardianInfo.phone
                });
              }

              await updateDoc(userRef, {
                guardianInfo: {
                  name: newPrimary.name,
                  phone: newPrimary.phone
                },
                additionalGuardians: additionalGuardians
              });

              setUserData(prev => ({
                ...prev!,
                guardianInfo: {
                  name: newPrimary.name,
                  phone: newPrimary.phone
                },
                additionalGuardians: additionalGuardians
              }));

              Alert.alert('Success', 'Primary guardian updated successfully');
            } catch (error) {
              console.error('Error switching guardians:', error);
              Alert.alert('Error', 'Failed to switch guardians');
            } finally {
              setLoading(false);
            }
          },
          style: 'destructive',
        },
      ]
    );
  };

  const handleEegDataSharingConsent = async (consent: boolean) => {
    if (!user) return;

    try {
      setLoading(true);
      const userRef = doc(db, 'users', user.uid);
      
      await updateDoc(userRef, {
        'settings.eegDataSharingConsent': consent
      });

      setUserData(prev => ({
        ...prev!,
        settings: {
          ...prev?.settings,
          eegDataSharingConsent: consent
        }
      }));

      setEegDataSharingConsent(consent);
      Alert.alert('Success', 'Your privacy settings have been updated');
    } catch (error) {
      console.error('Error updating privacy settings:', error);
      Alert.alert('Error', 'Failed to update privacy settings');
    } finally {
      setLoading(false);
    }
  };

  const handleSignOut = async () => {
    try {
      setLoading(true);
      await auth.signOut();
    } catch (error) {
      Alert.alert('Error', 'Failed to sign out');
    } finally {
      setLoading(false);
    }
  };

  const menuItems = [
    {
      icon: 'person-outline',
      title: 'Edit Profile',
      onPress: handleEditProfile,
    },
    {
      icon: 'people-outline',
      title: 'Manage Guardians',
      onPress: handleManageGuardians,
    },
    {
      icon: 'notifications-outline',
      title: 'Notifications',
      onPress: () => Alert.alert('Coming Soon', 'Notification settings will be available soon'),
    },
    {
      icon: 'lock-closed-outline',
      title: 'Privacy',
      onPress: () => setIsPrivacyModalVisible(true),
    },
    {
      icon: 'help-circle-outline',
      title: 'Help & Support',
      onPress: () => Alert.alert('Coming Soon', 'Help center will be available soon'),
    },
    {
      icon: 'information-circle-outline',
      title: 'About',
      onPress: () => Alert.alert('About', 'App Version 1.0.0'),
    },
  ];

  if (isLoading) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color={theme.colors.accent.teal} />
      </View>
    );
  }

  return (
    <SafeAreaView style={styles.container}>
      <ScrollView 
        style={styles.scrollView}
        contentContainerStyle={[
          styles.scrollViewContent,
          { paddingBottom: Platform.OS === 'ios' ? height * 0.15 : height * 0.12 }
        ]}
      >
        <View style={[styles.header, { padding: spacing.xlarge }]}>
          <View style={styles.profileInfo}>
            <Text style={[styles.name, { fontSize: fontSize.xlarge }]}>
              {userData?.personalInfo?.name || 'User Name'}
            </Text>
            <Text style={[styles.email, { fontSize: fontSize.medium }]}>
              {user?.email}
            </Text>
          </View>
        </View>

        <View style={[styles.section, { marginTop: spacing.xlarge }]}>
          <Text style={[styles.sectionTitle, { 
            fontSize: fontSize.large,
            marginVertical: spacing.medium 
          }]}>
            Personal Information
          </Text>
          <View style={[styles.infoCard, { padding: spacing.large }]}>
            <View style={styles.infoRow}>
              <Text style={[styles.infoLabel, { fontSize: fontSize.medium }]}>Phone:</Text>
              <Text style={[styles.infoValue, { fontSize: fontSize.medium }]}>
                {userData?.personalInfo?.phone || 'Not provided'}
              </Text>
            </View>
            <View style={styles.infoRow}>
              <Text style={[styles.infoLabel, { fontSize: fontSize.medium }]}>Member Since:</Text>
              <Text style={[styles.infoValue, { fontSize: fontSize.medium }]}>
                {userData?.personalInfo?.createdAt ? new Date(userData.personalInfo.createdAt).toLocaleDateString('en-US', { month: '2-digit', day: '2-digit', year: 'numeric' }) : 'Not available'}
              </Text>
            </View>
          </View>
        </View>

        <View style={styles.section}>
          <Text style={[styles.sectionTitle, { 
            fontSize: fontSize.large,
            marginVertical: spacing.medium
          }]}>
            Guardian Information
          </Text>
          <View style={[styles.infoCard, { padding: spacing.large }]}>
            <View style={styles.infoRow}>
              <Text style={[styles.infoLabel, { fontSize: fontSize.medium }]}>Guardian's Name:</Text>
              <Text style={[styles.infoValue, { fontSize: fontSize.medium }]}>
                {userData?.guardianInfo?.name || 'Not provided'}
              </Text>
            </View>
            <View style={styles.infoRow}>
              <Text style={[styles.infoLabel, { fontSize: fontSize.medium }]}>Guardian's Phone:</Text>
              <Text style={[styles.infoValue, { fontSize: fontSize.medium }]}>
                {userData?.guardianInfo?.phone || 'Not provided'}
              </Text>
            </View>
          </View>

          {userData?.additionalGuardians?.map((guardian, index) => (
            <View key={index} style={[styles.infoCard, { padding: spacing.large }]}>
              <View style={styles.infoRow}>
                <Text style={[styles.infoLabel, { fontSize: fontSize.medium }]}>Additional Guardian {index + 1}:</Text>
                <Text style={[styles.infoValue, { fontSize: fontSize.medium }]}>{guardian.name}</Text>
              </View>
              <View style={styles.infoRow}>
                <Text style={[styles.infoLabel, { fontSize: fontSize.medium }]}>Phone:</Text>
                <Text style={[styles.infoValue, { fontSize: fontSize.medium }]}>{guardian.phone}</Text>
              </View>
            </View>
          ))}

          <TouchableOpacity
            style={[styles.addGuardianButton, { padding: spacing.large }]}
            onPress={() => setIsAddGuardianModalVisible(true)}
          >
            <Ionicons name="add-circle-outline" size={width * 0.06} color={theme.colors.accent.teal} />
            <Text style={[styles.addGuardianText, { 
              fontSize: fontSize.medium,
              marginLeft: spacing.medium
            }]}>
              Add Another Guardian
            </Text>
          </TouchableOpacity>
        </View>

        <View style={styles.section}>
          <Text style={[styles.sectionTitle, { 
            fontSize: fontSize.large,
            marginVertical: spacing.medium 
          }]}>
            Account Settings
          </Text>
          {menuItems.map((item, index) => (
            <TouchableOpacity
              key={index}
              style={[styles.menuItem, { paddingVertical: spacing.large }]}
              onPress={item.onPress}
            >
              <View style={styles.menuItemLeft}>
                <Ionicons name={item.icon as any} size={width * 0.06} color={theme.colors.text.primary} />
                <Text style={[styles.menuItemText, { 
                  fontSize: fontSize.medium,
                  marginLeft: spacing.large
                }]}>
                  {item.title}
                </Text>
              </View>
              <Ionicons name="chevron-forward" size={width * 0.06} color={theme.colors.text.secondary} />
            </TouchableOpacity>
          ))}
        </View>

        <TouchableOpacity
          style={[styles.signOutButton, { 
            margin: spacing.xlarge,
            padding: spacing.large
          }]}
          onPress={handleSignOut}
          disabled={loading}
        >
          <Text style={[styles.signOutText, { fontSize: fontSize.medium }]}>Sign Out</Text>
        </TouchableOpacity>

        {/* Edit Profile Modal */}
        <Modal
          visible={isEditProfileModalVisible}
          transparent
          animationType="slide"
          onRequestClose={() => setIsEditProfileModalVisible(false)}
        >
          <View style={styles.modalContainer}>
            <View style={[styles.modalContent, { 
              padding: spacing.xlarge,
              width: width > 600 ? '70%' : '90%'
            }]}>
              <View style={styles.modalHeader}>
                <Text style={[styles.modalTitle, { fontSize: fontSize.large }]}>Edit Profile</Text>
                <TouchableOpacity 
                  style={styles.closeButton}
                  onPress={() => setIsEditProfileModalVisible(false)}
                >
                  <Ionicons name="close" size={width * 0.06} color={theme.colors.text.secondary} />
                </TouchableOpacity>
              </View>
              <View style={[styles.formContainer, { gap: spacing.large }]}>
                <View>
                  <Text style={[styles.formLabel, { fontSize: fontSize.medium }]}>Full Name</Text>
                  <TextInput
                    style={[styles.input, { 
                      padding: spacing.large,
                      fontSize: fontSize.medium
                    }]}
                    value={editedProfile.name}
                    onChangeText={(text) => setEditedProfile(prev => ({ ...prev, name: text }))}
                    placeholder="Enter your full name"
                  />
                </View>
                <View>
                  <Text style={[styles.formLabel, { fontSize: fontSize.medium }]}>Phone Number</Text>
                  <TextInput
                    style={[styles.input, { 
                      padding: spacing.large,
                      fontSize: fontSize.medium
                    }]}
                    value={editedProfile.phone}
                    onChangeText={(text) => setEditedProfile(prev => ({ ...prev, phone: text }))}
                    placeholder="Enter your phone number with country code (+1)"
                    keyboardType="phone-pad"
                  />
                </View>
                <TouchableOpacity
                  style={[styles.submitButton, 
                    loading && styles.submitButtonDisabled,
                    { padding: spacing.large, marginTop: spacing.medium }
                  ]}
                  onPress={handleUpdateProfile}
                  disabled={loading}
                >
                  {loading ? (
                    <ActivityIndicator color={theme.colors.background.primary} />
                  ) : (
                    <Text style={[styles.submitButtonText, { fontSize: fontSize.medium }]}>
                      Update Profile
                    </Text>
                  )}
                </TouchableOpacity>
              </View>
            </View>
          </View>
        </Modal>

        {/* Manage Guardians Modal */}
        <Modal
          visible={isManageGuardiansModalVisible}
          transparent
          animationType="slide"
          onRequestClose={() => setIsManageGuardiansModalVisible(false)}
        >
          <View style={styles.modalContainer}>
            <View style={[styles.modalContent, { 
              padding: spacing.xlarge, 
              width: width > 600 ? '80%' : '90%',
              maxHeight: height * 0.8
            }]}>
              <View style={styles.modalHeader}>
                <Text style={[styles.modalTitle, { fontSize: fontSize.large }]}>
                  Manage Guardians
                </Text>
                <TouchableOpacity 
                  style={styles.closeButton}
                  onPress={() => setIsManageGuardiansModalVisible(false)}
                >
                  <Ionicons name="close" size={width * 0.06} color={theme.colors.text.secondary} />
                </TouchableOpacity>
              </View>
              
              <ScrollView style={{ maxHeight: height * 0.5 }}>
                <View style={[styles.infoCard, { 
                  marginBottom: spacing.medium,
                  padding: spacing.large 
                }]}>
                  <Text style={[styles.sectionSubtitle, { 
                    fontSize: fontSize.medium,
                    marginBottom: spacing.medium
                  }]}>
                    Primary Guardian
                  </Text>
                  <View style={styles.infoRow}>
                    <Text style={[styles.infoLabel, { fontSize: fontSize.medium }]}>Name:</Text>
                    <Text style={[styles.infoValue, { fontSize: fontSize.medium }]}>
                      {userData?.guardianInfo?.name || 'Not provided'}
                    </Text>
                  </View>
                  <View style={styles.infoRow}>
                    <Text style={[styles.infoLabel, { fontSize: fontSize.medium }]}>Phone:</Text>
                    <Text style={[styles.infoValue, { fontSize: fontSize.medium }]}>
                      {userData?.guardianInfo?.phone || 'Not provided'}
                    </Text>
                  </View>
                </View>

                <Text style={[styles.sectionSubtitle, { 
                  fontSize: fontSize.medium,
                  marginTop: spacing.medium,
                  marginBottom: spacing.medium
                }]}>
                  Additional Guardians
                </Text>
                {userData?.additionalGuardians && userData.additionalGuardians.length > 0 ? (
                  userData.additionalGuardians.map((guardian, index) => (
                    <View key={index} style={[styles.infoCard, { 
                      marginBottom: spacing.medium,
                      padding: spacing.large
                    }]}>
                      <View style={styles.guardianHeader}>
                        <Text style={[styles.guardianTitle, { fontSize: fontSize.medium }]}>
                          Guardian {index + 1}
                        </Text>
                        <View style={styles.guardianActions}>
                          <TouchableOpacity 
                            onPress={() => handleSwitchGuardian(index)}
                            disabled={loading}
                            style={[styles.switchButton, { marginRight: spacing.medium }]}
                          >
                            <Ionicons name="swap-vertical" size={width * 0.05} color={theme.colors.accent.teal} />
                          </TouchableOpacity>
                          <TouchableOpacity 
                            onPress={() => handleRemoveGuardian(index)}
                            disabled={loading}
                          >
                            <Ionicons name="trash-outline" size={width * 0.05} color={theme.colors.danger} />
                          </TouchableOpacity>
                        </View>
                      </View>
                      <View style={styles.infoRow}>
                        <Text style={[styles.infoLabel, { fontSize: fontSize.medium }]}>Name:</Text>
                        <Text style={[styles.infoValue, { fontSize: fontSize.medium }]}>{guardian.name}</Text>
                      </View>
                      <View style={styles.infoRow}>
                        <Text style={[styles.infoLabel, { fontSize: fontSize.medium }]}>Phone:</Text>
                        <Text style={[styles.infoValue, { fontSize: fontSize.medium }]}>{guardian.phone}</Text>
                      </View>
                    </View>
                  ))
                ) : (
                  <Text style={[styles.noGuardiansText, { 
                    fontSize: fontSize.medium,
                    marginVertical: spacing.large
                  }]}>
                    No additional guardians added
                  </Text>
                )}
              </ScrollView>
              
              <TouchableOpacity
                style={[styles.addGuardianButton, { 
                  padding: spacing.large,
                  marginTop: spacing.large
                }]}
                onPress={() => {
                  setIsManageGuardiansModalVisible(false);
                  setIsAddGuardianModalVisible(true);
                }}
              >
                <Ionicons name="add-circle-outline" size={width * 0.06} color={theme.colors.accent.teal} />
                <Text style={[styles.addGuardianText, { 
                  fontSize: fontSize.medium,
                  marginLeft: spacing.medium
                }]}>
                  Add Another Guardian
                </Text>
              </TouchableOpacity>
            </View>
          </View>
        </Modal>

        {/* Add Guardian Modal */}
        <Modal
          visible={isAddGuardianModalVisible}
          animationType="slide"
          transparent={true}
        >
          <View style={styles.modalContainer}>
            <View style={[styles.modalContent, { 
              padding: spacing.xlarge,
              width: width > 600 ? '70%' : '90%'
            }]}>
              <View style={styles.modalHeader}>
                <Text style={[styles.modalTitle, { fontSize: fontSize.large }]}>
                  Add New Guardian
                </Text>
                <TouchableOpacity
                  onPress={() => setIsAddGuardianModalVisible(false)}
                  style={styles.closeButton}
                >
                  <Ionicons name="close" size={width * 0.06} color={theme.colors.text.primary} />
                </TouchableOpacity>
              </View>

              <View style={[styles.formContainer, { gap: spacing.large }]}>
                <Text style={[styles.formLabel, { fontSize: fontSize.medium }]}>
                  Guardian's Name
                </Text>
                <TextInput
                  style={[styles.input, { 
                    padding: spacing.large,
                    fontSize: fontSize.medium
                  }]}
                  value={newGuardian.name}
                  onChangeText={(text) => setNewGuardian(prev => ({ ...prev, name: text }))}
                  placeholder="Enter guardian's name"
                  placeholderTextColor={theme.colors.text.secondary}
                />

                <Text style={[styles.formLabel, { fontSize: fontSize.medium }]}>
                  Guardian's Phone
                </Text>
                <TextInput
                  style={[styles.input, { 
                    padding: spacing.large,
                    fontSize: fontSize.medium
                  }]}
                  value={newGuardian.phone}
                  onChangeText={(text) => setNewGuardian(prev => ({ ...prev, phone: text }))}
                  placeholder="Enter guardian's phone number with country code (+1)"
                  placeholderTextColor={theme.colors.text.secondary}
                  keyboardType="phone-pad"
                />

                <TouchableOpacity
                  style={[styles.submitButton, 
                    loading && styles.submitButtonDisabled,
                    { padding: spacing.large, marginTop: spacing.medium }
                  ]}
                  onPress={handleAddGuardian}
                  disabled={loading}
                >
                  {loading ? (
                    <ActivityIndicator color={theme.colors.background.primary} />
                  ) : (
                    <Text style={[styles.submitButtonText, { fontSize: fontSize.medium }]}>
                      Add Guardian
                    </Text>
                  )}
                </TouchableOpacity>
              </View>
            </View>
          </View>
        </Modal>

        {/* Privacy Policy Modal */}
        <Modal
          visible={isPrivacyModalVisible}
          transparent
          animationType="slide"
          onRequestClose={() => setIsPrivacyModalVisible(false)}
        >
          <View style={styles.modalContainer}>
            <View style={[styles.modalContent, { 
              padding: spacing.xlarge,
              width: width > 600 ? '70%' : '90%'
            }]}>
              <View style={styles.modalHeader}>
                <Text style={[styles.modalTitle, { fontSize: fontSize.large }]}>
                  Data Privacy and Sharing Policy
                </Text>
                <TouchableOpacity 
                  style={styles.closeButton}
                  onPress={() => setIsPrivacyModalVisible(false)}
                >
                  <Ionicons name="close" size={width * 0.06} color={theme.colors.text.secondary} />
                </TouchableOpacity>
              </View>

              <ScrollView style={styles.privacyContent}>
                <Text style={[styles.privacyText, { fontSize: fontSize.medium }]}>
                  Your EEG recordings are securely stored and fully protected — no one, including our team, can access your data without your explicit consent. This is a strict guarantee.
                </Text>
                <Text style={[styles.privacyText, { fontSize: fontSize.medium, marginTop: spacing.medium }]}>
                  However, if you choose to support our efforts in improving the accuracy of our models, you may voluntarily agree to share your EEG data with us. In return, you'll receive a 30% discount on your monthly subscription for one year.
                </Text>
                <Text style={[styles.privacyText, { fontSize: fontSize.medium, marginTop: spacing.medium }]}>
                  Please note that in this case, only your EEG data will be collected — no personally identifiable information such as your name, phone number, or contact details will ever be shared or stored.
                </Text>

                {!eegDataSharingConsent && (
                  <TouchableOpacity
                    style={[styles.consentButton, { 
                      marginTop: spacing.xlarge,
                      padding: spacing.large
                    }]}
                    onPress={() => handleEegDataSharingConsent(true)}
                    disabled={loading}
                  >
                    <Text style={[styles.consentButtonText, { fontSize: fontSize.medium }]}>
                      I Agree to Share EEG Data
                    </Text>
                  </TouchableOpacity>
                )}

                {eegDataSharingConsent && (
                  <View style={[styles.consentStatus, { marginTop: spacing.xlarge }]}>
                    <Ionicons name="checkmark-circle" size={width * 0.06} color={theme.colors.success} />
                    <Text style={[styles.consentStatusText, { 
                      fontSize: fontSize.medium,
                      marginLeft: spacing.small
                    }]}>
                      You have agreed to share EEG data
                    </Text>
                  </View>
                )}
              </ScrollView>
            </View>
          </View>
        </Modal>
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
  scrollViewContent: {
    // Padding bottom is set dynamically based on device height
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: theme.colors.background.secondary,
  },
  header: {
    alignItems: 'center',
    backgroundColor: theme.colors.background.primary,
    borderBottomLeftRadius: theme.borderRadius.xl,
    borderBottomRightRadius: theme.borderRadius.xl,
    ...theme.shadows.base,
  },
  profileInfo: {
    alignItems: 'center',
  },
  name: {
    fontWeight: theme.typography.fontWeight.bold,
    color: theme.colors.text.primary,
    marginBottom: 4,
  },
  email: {
    color: theme.colors.text.secondary,
  },
  section: {
    backgroundColor: theme.colors.background.primary,
    marginTop: 16,
    paddingHorizontal: 16,
  },
  sectionTitle: {
    fontWeight: theme.typography.fontWeight.bold,
    color: theme.colors.text.primary,
  },
  infoCard: {
    backgroundColor: theme.colors.background.secondary,
    borderRadius: theme.borderRadius.lg,
    marginBottom: 12,
    ...theme.shadows.sm,
  },
  infoRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 8,
  },
  infoLabel: {
    color: theme.colors.text.secondary,
  },
  infoValue: {
    color: theme.colors.text.primary,
    fontWeight: theme.typography.fontWeight.medium,
  },
  addGuardianButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: theme.colors.accent.teal + '20',
    borderRadius: theme.borderRadius.lg,
    marginBottom: 16,
  },
  addGuardianText: {
    color: theme.colors.accent.teal,
    fontWeight: theme.typography.fontWeight.medium,
  },
  menuItem: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderBottomWidth: 1,
    borderBottomColor: theme.colors.gray[200],
  },
  menuItemLeft: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  menuItemText: {
    color: theme.colors.text.primary,
  },
  signOutButton: {
    backgroundColor: theme.colors.danger,
    borderRadius: theme.borderRadius.lg,
    alignItems: 'center',
  },
  signOutText: {
    color: theme.colors.background.primary,
    fontWeight: theme.typography.fontWeight.medium,
  },
  modalContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
  },
  modalContent: {
    backgroundColor: theme.colors.background.primary,
    borderRadius: theme.borderRadius.lg,
    ...theme.shadows.lg,
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
  },
  modalTitle: {
    fontWeight: theme.typography.fontWeight.bold,
    color: theme.colors.text.primary,
  },
  closeButton: {
    padding: 4,
  },
  formContainer: {
    // Gap is set dynamically
  },
  formLabel: {
    color: theme.colors.text.primary,
    marginBottom: 4,
  },
  input: {
    borderWidth: 1,
    borderColor: theme.colors.gray[300],
    borderRadius: theme.borderRadius.lg,
    color: theme.colors.text.primary,
    backgroundColor: theme.colors.background.secondary,
  },
  submitButton: {
    backgroundColor: theme.colors.accent.teal,
    borderRadius: theme.borderRadius.lg,
    alignItems: 'center',
  },
  submitButtonDisabled: {
    opacity: 0.7,
  },
  submitButtonText: {
    color: theme.colors.background.primary,
    fontWeight: theme.typography.fontWeight.medium,
  },
  guardianHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  guardianTitle: {
    fontWeight: theme.typography.fontWeight.semibold,
    color: theme.colors.text.primary,
  },
  guardianActions: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  switchButton: {
    padding: 4,
  },
  sectionSubtitle: {
    fontWeight: theme.typography.fontWeight.semibold,
    color: theme.colors.text.primary,
  },
  noGuardiansText: {
    color: theme.colors.text.secondary,
    textAlign: 'center',
    fontStyle: 'italic',
  },
  privacyContent: {
    maxHeight: 400,
  },
  privacyText: {
    color: theme.colors.text.primary,
    lineHeight: 24,
  },
  consentButton: {
    backgroundColor: theme.colors.accent.teal,
    borderRadius: theme.borderRadius.lg,
    alignItems: 'center',
    marginTop: 24,
    padding: 16,
  },
  consentButtonText: {
    color: theme.colors.background.primary,
    fontWeight: theme.typography.fontWeight.medium,
  },
  consentStatus: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 24,
  },
  consentStatusText: {
    color: theme.colors.success,
    fontWeight: theme.typography.fontWeight.medium,
  },
});