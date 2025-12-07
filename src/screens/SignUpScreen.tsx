import React, { useState } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  Alert,
  ScrollView,
  ActivityIndicator,
  SafeAreaView,
  Modal,
  FlatList,
  Image,
  useWindowDimensions,
} from 'react-native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { createUserWithEmailAndPassword } from 'firebase/auth';
import { doc, setDoc } from 'firebase/firestore';
import { auth, db } from '../config/firebase';
import { Ionicons } from '@expo/vector-icons';
import { theme } from '../theme/theme';

// Country codes data - Remove duplicates and improve formatting
const countryCodes = [
  { code: '+1', country: 'United States/Canada' },
  { code: '+7', country: 'Russia/Kazakhstan' },
  { code: '+20', country: 'Egypt' },
  { code: '+27', country: 'South Africa' },
  { code: '+30', country: 'Greece' },
  { code: '+31', country: 'Netherlands' },
  { code: '+32', country: 'Belgium' },
  { code: '+33', country: 'France' },
  { code: '+34', country: 'Spain' },
  { code: '+36', country: 'Hungary' },
  { code: '+39', country: 'Italy' },
  { code: '+40', country: 'Romania' },
  { code: '+41', country: 'Switzerland' },
  { code: '+43', country: 'Austria' },
  { code: '+44', country: 'United Kingdom' },
  { code: '+45', country: 'Denmark' },
  { code: '+46', country: 'Sweden' },
  { code: '+47', country: 'Norway' },
  { code: '+48', country: 'Poland' },
  { code: '+49', country: 'Germany' },
  { code: '+51', country: 'Peru' },
  { code: '+52', country: 'Mexico' },
  { code: '+53', country: 'Cuba' },
  { code: '+54', country: 'Argentina' },
  { code: '+55', country: 'Brazil' },
  { code: '+56', country: 'Chile' },
  { code: '+57', country: 'Colombia' },
  { code: '+58', country: 'Venezuela' },
  { code: '+60', country: 'Malaysia' },
  { code: '+61', country: 'Australia' },
  { code: '+62', country: 'Indonesia' },
  { code: '+63', country: 'Philippines' },
  { code: '+64', country: 'New Zealand' },
  { code: '+65', country: 'Singapore' },
  { code: '+66', country: 'Thailand' },
  { code: '+81', country: 'Japan' },
  { code: '+82', country: 'South Korea' },
  { code: '+84', country: 'Vietnam' },
  { code: '+86', country: 'China' },
  { code: '+90', country: 'Turkey' },
  { code: '+91', country: 'India' },
  { code: '+92', country: 'Pakistan' },
  { code: '+93', country: 'Afghanistan' },
  { code: '+94', country: 'Sri Lanka' },
  { code: '+95', country: 'Myanmar' },
  { code: '+98', country: 'Iran' },
  { code: '+212', country: 'Morocco' },
  { code: '+213', country: 'Algeria' },
  { code: '+216', country: 'Tunisia' },
  { code: '+218', country: 'Libya' },
  { code: '+220', country: 'Gambia' },
  { code: '+221', country: 'Senegal' },
  { code: '+222', country: 'Mauritania' },
  { code: '+223', country: 'Mali' },
  { code: '+224', country: 'Guinea' },
  { code: '+225', country: 'Ivory Coast' },
  { code: '+226', country: 'Burkina Faso' },
  { code: '+227', country: 'Niger' },
  { code: '+228', country: 'Togo' },
  { code: '+229', country: 'Benin' },
  { code: '+230', country: 'Mauritius' },
  { code: '+231', country: 'Liberia' },
  { code: '+232', country: 'Sierra Leone' },
  { code: '+233', country: 'Ghana' },
  { code: '+234', country: 'Nigeria' },
  { code: '+235', country: 'Chad' },
  { code: '+236', country: 'Central African Republic' },
  { code: '+237', country: 'Cameroon' },
  { code: '+238', country: 'Cape Verde' },
  { code: '+239', country: 'Sao Tome and Principe' },
  { code: '+240', country: 'Equatorial Guinea' },
  { code: '+241', country: 'Gabon' },
  { code: '+242', country: 'Republic of the Congo' },
  { code: '+243', country: 'Democratic Republic of the Congo' },
  { code: '+244', country: 'Angola' },
  { code: '+245', country: 'Guinea-Bissau' },
  { code: '+246', country: 'British Indian Ocean Territory' },
  { code: '+248', country: 'Seychelles' },
  { code: '+249', country: 'Sudan' },
  { code: '+250', country: 'Rwanda' },
  { code: '+251', country: 'Ethiopia' },
  { code: '+252', country: 'Somalia' },
  { code: '+253', country: 'Djibouti' },
  { code: '+254', country: 'Kenya' },
  { code: '+255', country: 'Tanzania' },
  { code: '+256', country: 'Uganda' },
  { code: '+257', country: 'Burundi' },
  { code: '+258', country: 'Mozambique' },
  { code: '+260', country: 'Zambia' },
  { code: '+261', country: 'Madagascar' },
  { code: '+262', country: 'Reunion' },
  { code: '+263', country: 'Zimbabwe' },
  { code: '+264', country: 'Namibia' },
  { code: '+265', country: 'Malawi' },
  { code: '+266', country: 'Lesotho' },
  { code: '+267', country: 'Botswana' },
  { code: '+268', country: 'Swaziland' },
  { code: '+269', country: 'Comoros' },
  { code: '+290', country: 'Saint Helena' },
  { code: '+291', country: 'Eritrea' },
  { code: '+297', country: 'Aruba' },
  { code: '+298', country: 'Faroe Islands' },
  { code: '+299', country: 'Greenland' },
  { code: '+350', country: 'Gibraltar' },
  { code: '+351', country: 'Portugal' },
  { code: '+352', country: 'Luxembourg' },
  { code: '+353', country: 'Ireland' },
  { code: '+354', country: 'Iceland' },
  { code: '+355', country: 'Albania' },
  { code: '+356', country: 'Malta' },
  { code: '+357', country: 'Cyprus' },
  { code: '+358', country: 'Finland' },
  { code: '+359', country: 'Bulgaria' },
  { code: '+370', country: 'Lithuania' },
  { code: '+371', country: 'Latvia' },
  { code: '+372', country: 'Estonia' },
  { code: '+373', country: 'Moldova' },
  { code: '+374', country: 'Armenia' },
  { code: '+375', country: 'Belarus' },
  { code: '+376', country: 'Andorra' },
  { code: '+377', country: 'Monaco' },
  { code: '+378', country: 'San Marino' },
  { code: '+379', country: 'Vatican' },
  { code: '+380', country: 'Ukraine' },
  { code: '+381', country: 'Serbia' },
  { code: '+382', country: 'Montenegro' },
  { code: '+383', country: 'Kosovo' },
  { code: '+385', country: 'Croatia' },
  { code: '+386', country: 'Slovenia' },
  { code: '+387', country: 'Bosnia and Herzegovina' },
  { code: '+389', country: 'Macedonia' },
  { code: '+420', country: 'Czech Republic' },
  { code: '+421', country: 'Slovakia' },
  { code: '+423', country: 'Liechtenstein' },
  { code: '+500', country: 'Falkland Islands' },
  { code: '+501', country: 'Belize' },
  { code: '+502', country: 'Guatemala' },
  { code: '+503', country: 'El Salvador' },
  { code: '+504', country: 'Honduras' },
  { code: '+505', country: 'Nicaragua' },
  { code: '+506', country: 'Costa Rica' },
  { code: '+507', country: 'Panama' },
  { code: '+508', country: 'Saint Pierre and Miquelon' },
  { code: '+509', country: 'Haiti' },
  { code: '+590', country: 'Saint Barthelemy' },
  { code: '+591', country: 'Bolivia' },
  { code: '+592', country: 'Guyana' },
  { code: '+593', country: 'Ecuador' },
  { code: '+595', country: 'Paraguay' },
  { code: '+597', country: 'Suriname' },
  { code: '+598', country: 'Uruguay' },
  { code: '+670', country: 'East Timor' },
  { code: '+672', country: 'Antarctica' },
  { code: '+673', country: 'Brunei' },
  { code: '+674', country: 'Nauru' },
  { code: '+675', country: 'Papua New Guinea' },
  { code: '+676', country: 'Tonga' },
  { code: '+677', country: 'Solomon Islands' },
  { code: '+678', country: 'Vanuatu' },
  { code: '+679', country: 'Fiji' },
  { code: '+680', country: 'Palau' },
  { code: '+681', country: 'Wallis and Futuna' },
  { code: '+682', country: 'Cook Islands' },
  { code: '+683', country: 'Niue' },
  { code: '+685', country: 'Samoa' },
  { code: '+686', country: 'Kiribati' },
  { code: '+687', country: 'New Caledonia' },
  { code: '+688', country: 'Tuvalu' },
  { code: '+689', country: 'French Polynesia' },
  { code: '+690', country: 'Tokelau' },
  { code: '+691', country: 'Micronesia' },
  { code: '+692', country: 'Marshall Islands' },
  { code: '+850', country: 'North Korea' },
  { code: '+852', country: 'Hong Kong' },
  { code: '+853', country: 'Macau' },
  { code: '+855', country: 'Cambodia' },
  { code: '+856', country: 'Laos' },
  { code: '+880', country: 'Bangladesh' },
  { code: '+886', country: 'Taiwan' },
  { code: '+960', country: 'Maldives' },
  { code: '+961', country: 'Lebanon' },
  { code: '+962', country: 'Jordan' },
  { code: '+963', country: 'Syria' },
  { code: '+964', country: 'Iraq' },
  { code: '+965', country: 'Kuwait' },
  { code: '+966', country: 'Saudi Arabia' },
  { code: '+967', country: 'Yemen' },
  { code: '+968', country: 'Oman' },
  { code: '+970', country: 'Palestine' },
  { code: '+971', country: 'United Arab Emirates' },
  { code: '+972', country: 'Israel' },
  { code: '+973', country: 'Bahrain' },
  { code: '+974', country: 'Qatar' },
  { code: '+975', country: 'Bhutan' },
  { code: '+976', country: 'Mongolia' },
  { code: '+977', country: 'Nepal' },
  { code: '+992', country: 'Tajikistan' },
  { code: '+993', country: 'Turkmenistan' },
  { code: '+994', country: 'Azerbaijan' },
  { code: '+995', country: 'Georgia' },
  { code: '+996', country: 'Kyrgyzstan' },
  { code: '+998', country: 'Uzbekistan' },
];

type RootStackParamList = {
  SignIn: undefined;
  SignUp: undefined;
};

type SignUpScreenProps = {
  navigation: NativeStackNavigationProp<RootStackParamList, 'SignUp'>;
};

export default function SignUpScreen({ navigation }: SignUpScreenProps) {
  const { width, height } = useWindowDimensions();
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [phoneNumber, setPhoneNumber] = useState('');
  const [guardianPhoneNumber, setGuardianPhoneNumber] = useState('');
  const [selectedCountryCode, setSelectedCountryCode] = useState('+1');
  const [selectedGuardianCountryCode, setSelectedGuardianCountryCode] = useState('+1');
  const [showCountryCodeModal, setShowCountryCodeModal] = useState(false);
  const [showGuardianCountryCodeModal, setShowGuardianCountryCodeModal] = useState(false);
  const [loading, setLoading] = useState(false);
  const [searchText, setSearchText] = useState('');
  const [guardianSearchText, setGuardianSearchText] = useState('');
  
  // Calculate responsive sizes
  const fontSize = {
    sm: Math.max(12, width * 0.03),
    base: Math.max(14, width * 0.035),
    lg: Math.max(16, width * 0.04),
    xl: Math.max(18, width * 0.045),
    '2xl': Math.max(22, width * 0.055),
  };
  
  const spacing = {
    xs: Math.max(4, width * 0.01),
    sm: Math.max(8, width * 0.02),
    base: Math.max(12, width * 0.03),
    lg: Math.max(16, width * 0.04),
    xl: Math.max(24, width * 0.06),
    '2xl': Math.max(32, width * 0.08),
  };

  const iconSize = {
    small: Math.max(16, width * 0.04),
    medium: Math.max(20, width * 0.05),
    large: Math.max(24, width * 0.06),
  };
  
  // Calculate logo size based on screen width
  const logoSize = Math.min(width * 0.3, 120);
  
  // Calculate input height
  const inputHeight = Math.max(45, height * 0.055);
  
  // Filter country codes based on search text
  const filteredCountryCodes = countryCodes.filter(
    item => 
      item.country.toLowerCase().includes(searchText.toLowerCase()) ||
      item.code.toLowerCase().includes(searchText.toLowerCase())
  );
  
  const filteredGuardianCountryCodes = countryCodes.filter(
    item => 
      item.country.toLowerCase().includes(guardianSearchText.toLowerCase()) ||
      item.code.toLowerCase().includes(guardianSearchText.toLowerCase())
  );

  const handleSignUp = async () => {
    if (!name || !email || !password || !confirmPassword || !phoneNumber || !guardianPhoneNumber) {
      Alert.alert('Error', 'Please fill in all fields');
      return;
    }

    if (password !== confirmPassword) {
      Alert.alert('Error', 'Passwords do not match');
      return;
    }

    try {
      setLoading(true);
      const userCredential = await createUserWithEmailAndPassword(auth, email, password);
      const user = userCredential.user;

      // Save additional user data to Firestore
      await setDoc(doc(db, 'users', user.uid), {
        personalInfo: {
          name,
          email,
          phone: selectedCountryCode + phoneNumber,
          guardianPhone: selectedGuardianCountryCode + guardianPhoneNumber,
          createdAt: new Date().toISOString()
        }
      });

      Alert.alert('Success', 'Your account has been created!');
      navigation.navigate('SignIn');
    } catch (error: any) {
      let errorMessage = 'An error occurred during sign up';
      if (error.code === 'auth/email-already-in-use') {
        errorMessage = 'Email already in use';
      } else if (error.code === 'auth/invalid-email') {
        errorMessage = 'Invalid email address';
      } else if (error.code === 'auth/weak-password') {
        errorMessage = 'Password is too weak';
      }
      Alert.alert('Error', errorMessage);
    } finally {
      setLoading(false);
    }
  };

  const renderCountryCodeModal = () => (
    <Modal
      visible={showCountryCodeModal}
      transparent
      animationType="slide"
      onRequestClose={() => {
        setShowCountryCodeModal(false);
        setSearchText('');
      }}
    >
      <View style={styles.modalOverlay}>
        <View style={[styles.modalContainer, { 
          maxHeight: height * 0.7,
          width: width * 0.9
        }]}>
          <View style={[styles.modalHeader, { marginBottom: spacing.base }]}>
            <Text style={[styles.modalTitle, { 
              fontSize: fontSize.lg,
              flex: 1,
              textAlign: 'center' 
            }]}>
              Select Country Code
            </Text>
            <TouchableOpacity 
              style={styles.closeButton}
              onPress={() => {
                setShowCountryCodeModal(false);
                setSearchText('');
              }}
            >
              <Ionicons name="close" size={iconSize.medium} color={theme.colors.text.primary} />
            </TouchableOpacity>
          </View>
          
          <View style={[styles.searchContainer, { 
            marginBottom: spacing.base,
            height: inputHeight
          }]}>
            <Ionicons 
              name="search" 
              size={iconSize.medium} 
              color={theme.colors.gray[600]} 
              style={{ marginRight: spacing.sm }}
            />
            <TextInput
              style={[styles.searchInput, { fontSize: fontSize.base }]}
              placeholder="Search country or code"
              value={searchText}
              onChangeText={setSearchText}
              autoCapitalize="none"
              returnKeyType="search"
              clearButtonMode="while-editing"
            />
            {searchText.length > 0 && (
              <TouchableOpacity onPress={() => setSearchText('')}>
                <Ionicons name="close-circle" size={iconSize.medium} color={theme.colors.gray[400]} />
              </TouchableOpacity>
            )}
          </View>
          
          {filteredCountryCodes.length === 0 ? (
            <View style={styles.noResultsContainer}>
              <Ionicons 
                name="search-outline" 
                size={iconSize.large} 
                color={theme.colors.gray[400]}
                style={{ marginBottom: spacing.base }}
              />
              <Text style={{ 
                fontSize: fontSize.base,
                color: theme.colors.text.secondary,
                textAlign: 'center'
              }}>
                No countries found matching "{searchText}"
              </Text>
            </View>
          ) : (
            <FlatList
              data={filteredCountryCodes}
              keyExtractor={(item) => item.code}
              showsVerticalScrollIndicator={false}
              initialNumToRender={15}
              renderItem={({ item }) => (
                <TouchableOpacity
                  style={[styles.countryItem, { 
                    height: inputHeight,
                    paddingHorizontal: spacing.base,
                    flexDirection: 'row',
                    alignItems: 'center',
                    justifyContent: 'space-between'
                  }]}
                  onPress={() => {
                    setSelectedCountryCode(item.code);
                    setShowCountryCodeModal(false);
                    setSearchText('');
                  }}
                >
                  <Text style={{ 
                    fontSize: fontSize.base,
                    color: theme.colors.accent.teal,
                    fontWeight: theme.typography.fontWeight.bold,
                    width: '20%',
                  }}>{item.code}</Text>
                  <Text style={{ 
                    fontSize: fontSize.base,
                    fontWeight: theme.typography.fontWeight.medium,
                    width: '80%',
                  }}>{item.country}</Text>
                </TouchableOpacity>
              )}
            />
          )}
        </View>
      </View>
    </Modal>
  );

  const renderGuardianCountryCodeModal = () => (
    <Modal
      visible={showGuardianCountryCodeModal}
      transparent
      animationType="slide"
      onRequestClose={() => {
        setShowGuardianCountryCodeModal(false);
        setGuardianSearchText('');
      }}
    >
      <View style={styles.modalOverlay}>
        <View style={[styles.modalContainer, { 
          maxHeight: height * 0.7,
          width: width * 0.9
        }]}>
          <View style={[styles.modalHeader, { marginBottom: spacing.base }]}>
            <Text style={[styles.modalTitle, { 
              fontSize: fontSize.lg,
              flex: 1,
              textAlign: 'center' 
            }]}>
              Select Country Code
            </Text>
            <TouchableOpacity 
              style={styles.closeButton}
              onPress={() => {
                setShowGuardianCountryCodeModal(false);
                setGuardianSearchText('');
              }}
            >
              <Ionicons name="close" size={iconSize.medium} color={theme.colors.text.primary} />
            </TouchableOpacity>
          </View>
          
          <View style={[styles.searchContainer, { 
            marginBottom: spacing.base,
            height: inputHeight
          }]}>
            <Ionicons 
              name="search" 
              size={iconSize.medium} 
              color={theme.colors.gray[600]} 
              style={{ marginRight: spacing.sm }}
            />
            <TextInput
              style={[styles.searchInput, { fontSize: fontSize.base }]}
              placeholder="Search country or code"
              value={guardianSearchText}
              onChangeText={setGuardianSearchText}
              autoCapitalize="none"
              returnKeyType="search"
              clearButtonMode="while-editing"
            />
            {guardianSearchText.length > 0 && (
              <TouchableOpacity onPress={() => setGuardianSearchText('')}>
                <Ionicons name="close-circle" size={iconSize.medium} color={theme.colors.gray[400]} />
              </TouchableOpacity>
            )}
          </View>
          
          {filteredGuardianCountryCodes.length === 0 ? (
            <View style={styles.noResultsContainer}>
              <Ionicons 
                name="search-outline" 
                size={iconSize.large} 
                color={theme.colors.gray[400]}
                style={{ marginBottom: spacing.base }}
              />
              <Text style={{ 
                fontSize: fontSize.base,
                color: theme.colors.text.secondary,
                textAlign: 'center'
              }}>
                No countries found matching "{guardianSearchText}"
              </Text>
            </View>
          ) : (
            <FlatList
              data={filteredGuardianCountryCodes}
              keyExtractor={(item) => item.code}
              showsVerticalScrollIndicator={false}
              initialNumToRender={15}
              renderItem={({ item }) => (
                <TouchableOpacity
                  style={[styles.countryItem, { 
                    height: inputHeight,
                    paddingHorizontal: spacing.base,
                    flexDirection: 'row',
                    alignItems: 'center',
                    justifyContent: 'space-between'
                  }]}
                  onPress={() => {
                    setSelectedGuardianCountryCode(item.code);
                    setShowGuardianCountryCodeModal(false);
                    setGuardianSearchText('');
                  }}
                >
                  <Text style={{ 
                    fontSize: fontSize.base,
                    color: theme.colors.accent.teal,
                    fontWeight: theme.typography.fontWeight.bold,
                    width: '20%',
                  }}>{item.code}</Text>
                  <Text style={{ 
                    fontSize: fontSize.base,
                    fontWeight: theme.typography.fontWeight.medium,
                    flex: 1,
                    textAlign: 'center',
                  }}>{item.country}</Text>
                </TouchableOpacity>
              )}
            />
          )}
        </View>
      </View>
    </Modal>
  );

  return (
    <SafeAreaView style={styles.container}>
      <ScrollView 
        style={styles.scrollView}
        contentContainerStyle={{ 
          paddingVertical: spacing.xl,
          paddingHorizontal: spacing.lg,
          paddingBottom: height * 0.05 // Extra padding at bottom
        }}
      >
        <View style={styles.header}>
          <View style={[styles.logoContainer, { 
            width: logoSize, 
            height: logoSize, 
            borderRadius: logoSize / 2,
            marginBottom: spacing.base
          }]}>
            <Image 
              source={require('../../assets/logo.jpg')} 
              style={styles.logo} 
              resizeMode="contain"
            />
          </View>
          <Text style={[styles.title, { fontSize: fontSize['2xl'] }]}>Create Account</Text>
          <Text style={[styles.subtitle, { 
            fontSize: fontSize.base,
            marginTop: spacing.xs
          }]}>
            Set up your account to access patient information
          </Text>
        </View>

        <View style={{ gap: spacing.base, marginTop: spacing.xl, width: '100%' }}>
          <View style={[styles.inputContainer, { height: inputHeight }]}>
            <Ionicons 
              name="person-outline" 
              size={iconSize.medium} 
              color={theme.colors.gray[600]} 
              style={{ marginRight: spacing.sm }}
            />
            <TextInput
              style={[styles.input, { fontSize: fontSize.base }]}
              placeholder="Full Name"
              value={name}
              onChangeText={setName}
              autoComplete="name"
            />
          </View>

          <View style={[styles.inputContainer, { height: inputHeight }]}>
            <Ionicons 
              name="mail-outline" 
              size={iconSize.medium} 
              color={theme.colors.gray[600]} 
              style={{ marginRight: spacing.sm }}
            />
            <TextInput
              style={[styles.input, { fontSize: fontSize.base }]}
              placeholder="Email"
              value={email}
              onChangeText={setEmail}
              keyboardType="email-address"
              autoCapitalize="none"
              autoComplete="email"
            />
          </View>

          <View style={[styles.inputContainer, { height: inputHeight }]}>
            <Ionicons 
              name="lock-closed-outline" 
              size={iconSize.medium} 
              color={theme.colors.gray[600]} 
              style={{ marginRight: spacing.sm }}
            />
            <TextInput
              style={[styles.input, { fontSize: fontSize.base }]}
              placeholder="Password"
              value={password}
              onChangeText={setPassword}
              secureTextEntry
              autoComplete="password-new"
            />
          </View>

          <View style={[styles.inputContainer, { height: inputHeight }]}>
            <Ionicons 
              name="lock-closed-outline" 
              size={iconSize.medium} 
              color={theme.colors.gray[600]} 
              style={{ marginRight: spacing.sm }}
            />
            <TextInput
              style={[styles.input, { fontSize: fontSize.base }]}
              placeholder="Confirm Password"
              value={confirmPassword}
              onChangeText={setConfirmPassword}
              secureTextEntry
              autoComplete="password-new"
            />
          </View>

          <View style={[styles.phoneContainer, { height: inputHeight }]}>
            <TouchableOpacity 
              style={[styles.countryCodeButton, { 
                width: width * 0.25,
                paddingHorizontal: spacing.sm
              }]}
              onPress={() => setShowCountryCodeModal(true)}
            >
              <Text style={{ fontSize: fontSize.base }}>{selectedCountryCode}</Text>
              <Ionicons name="chevron-down" size={iconSize.small} color={theme.colors.gray[600]} />
            </TouchableOpacity>
            <View style={[styles.phoneInputContainer, { flex: 1 }]}>
              <Ionicons 
                name="call-outline" 
                size={iconSize.medium} 
                color={theme.colors.gray[600]} 
                style={{ marginRight: spacing.sm }}
              />
              <TextInput
                style={[styles.input, { fontSize: fontSize.base }]}
                placeholder="Phone Number"
                value={phoneNumber}
                onChangeText={setPhoneNumber}
                keyboardType="phone-pad"
                autoComplete="tel"
              />
            </View>
          </View>

          <View style={[styles.phoneContainer, { height: inputHeight }]}>
            <TouchableOpacity 
              style={[styles.countryCodeButton, { 
                width: width * 0.25,
                paddingHorizontal: spacing.sm
              }]}
              onPress={() => setShowGuardianCountryCodeModal(true)}
            >
              <Text style={{ fontSize: fontSize.base }}>{selectedGuardianCountryCode}</Text>
              <Ionicons name="chevron-down" size={iconSize.small} color={theme.colors.gray[600]} />
            </TouchableOpacity>
            <View style={[styles.phoneInputContainer, { flex: 1 }]}>
              <Ionicons 
                name="people-outline" 
                size={iconSize.medium} 
                color={theme.colors.gray[600]} 
                style={{ marginRight: spacing.sm }}
              />
              <TextInput
                style={[styles.input, { fontSize: fontSize.base }]}
                placeholder="Guardian's Phone Number"
                value={guardianPhoneNumber}
                onChangeText={setGuardianPhoneNumber}
                keyboardType="phone-pad"
                autoComplete="tel"
              />
            </View>
          </View>

          <TouchableOpacity 
            style={[
              styles.button, 
              { 
                height: inputHeight,
                marginTop: spacing.base
              },
              loading && styles.buttonDisabled
            ]} 
            onPress={handleSignUp}
            disabled={loading}
          >
            {loading ? (
              <ActivityIndicator color={theme.colors.white} />
            ) : (
              <Text style={[styles.buttonText, { fontSize: fontSize.base }]}>Create Account</Text>
            )}
          </TouchableOpacity>

          <TouchableOpacity
            style={[styles.linkButton, { marginTop: spacing.base }]}
            onPress={() => navigation.navigate('SignIn')}
          >
            <Text style={[styles.linkText, { fontSize: fontSize.base }]}>
              Already have an account? Sign In
            </Text>
          </TouchableOpacity>
        </View>
      </ScrollView>

      {renderCountryCodeModal()}
      {renderGuardianCountryCodeModal()}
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
    alignItems: 'center',
  },
  logoContainer: {
    backgroundColor: theme.colors.white,
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: theme.colors.gray[900],
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.1,
    shadowRadius: 6,
    elevation: 5,
    overflow: 'hidden',
  },
  logo: {
    width: '120%',
    height: '120%',
  },
  title: {
    fontWeight: theme.typography.fontWeight.bold,
    color: theme.colors.text.primary,
  },
  subtitle: {
    color: theme.colors.text.secondary,
    textAlign: 'center',
  },
  inputContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: theme.colors.background.primary,
    borderRadius: theme.borderRadius.lg,
    borderWidth: 1,
    borderColor: theme.colors.gray[200],
    paddingHorizontal: 12,
  },
  input: {
    flex: 1,
    color: theme.colors.text.primary,
  },
  phoneContainer: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  countryCodeButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: theme.colors.background.primary,
    borderRadius: theme.borderRadius.lg,
    borderWidth: 1,
    borderColor: theme.colors.gray[200],
    marginRight: 8,
    height: '100%',
  },
  phoneInputContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: theme.colors.background.primary,
    borderRadius: theme.borderRadius.lg,
    borderWidth: 1,
    borderColor: theme.colors.gray[200],
    paddingHorizontal: 12,
    height: '100%',
  },
  button: {
    backgroundColor: theme.colors.accent.teal,
    borderRadius: theme.borderRadius.lg,
    justifyContent: 'center',
    alignItems: 'center',
    ...theme.shadows.base,
  },
  buttonDisabled: {
    opacity: 0.7,
  },
  buttonText: {
    color: theme.colors.white,
    fontWeight: theme.typography.fontWeight.semibold,
  },
  linkButton: {
    alignItems: 'center',
  },
  linkText: {
    color: theme.colors.accent.teal,
  },
  modalOverlay: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
  },
  modalContainer: {
    backgroundColor: theme.colors.white,
    borderRadius: theme.borderRadius.lg,
    padding: 16,
    elevation: 5,
    shadowColor: theme.colors.gray[900],
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.25,
    shadowRadius: 3.84,
  },
  modalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  modalTitle: {
    fontWeight: theme.typography.fontWeight.bold,
  },
  closeButton: {
    padding: 4,
  },
  searchContainer: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  searchInput: {
    flex: 1,
  },
  noResultsContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingVertical: 20,
  },
  countryItem: {
    paddingVertical: 8,
    borderBottomWidth: 1,
    borderBottomColor: theme.colors.gray[200],
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
}); 