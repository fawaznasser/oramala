import React, { useState } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  Alert,
  ActivityIndicator,
  SafeAreaView,
  Image,
  useWindowDimensions,
} from 'react-native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { signInWithEmailAndPassword } from 'firebase/auth';
import { auth } from '../config/firebase';
import { Ionicons } from '@expo/vector-icons';
import { theme } from '../theme/theme';

type RootStackParamList = {
  SignIn: undefined;
  SignUp: undefined;
  Dashboard: undefined;
};

type SignInScreenProps = {
  navigation: NativeStackNavigationProp<RootStackParamList, 'SignIn'>;
};

export default function SignInScreen({ navigation }: SignInScreenProps) {
  const { width, height } = useWindowDimensions();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  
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
  };
  
  // Calculate logo size based on screen width
  const logoSize = Math.min(width * 0.35, 140);

  const handleSignIn = async () => {
    if (!email || !password) {
      Alert.alert('Error', 'Please fill in all fields');
      return;
    }

    try {
      setLoading(true);
      await signInWithEmailAndPassword(auth, email, password);
    } catch (error: any) {
      let errorMessage = 'An error occurred during sign in';
      if (error.code === 'auth/user-not-found') {
        errorMessage = 'No user found with this email';
      } else if (error.code === 'auth/wrong-password') {
        errorMessage = 'Wrong password';
      } else if (error.code === 'auth/invalid-email') {
        errorMessage = 'Invalid email address';
      }
      Alert.alert('Error', errorMessage);
    } finally {
      setLoading(false);
    }
  };

  return (
    <SafeAreaView style={styles.container}>
      <View style={[styles.content, { padding: spacing.xl }]}>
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
          <Text style={[styles.title, { 
            fontSize: fontSize['2xl'],
            marginTop: spacing.base,
            marginBottom: spacing.sm
          }]}>
            Welcome Back!
          </Text>
          <Text style={[styles.subtitle, { 
            fontSize: fontSize.base
          }]}>
            Log in to access your account
          </Text>
        </View>

        <View style={[styles.form, { gap: spacing.base }]}>
          <View style={[styles.inputContainer, { 
            paddingHorizontal: spacing.base 
          }]}>
            <Ionicons 
              name="mail-outline" 
              size={iconSize.medium} 
              color={theme.colors.gray[600]} 
              style={{ marginRight: spacing.sm }}
            />
            <TextInput
              style={[styles.input, { 
                height: Math.max(45, height * 0.06),
                fontSize: fontSize.base
              }]}
              placeholder="Email"
              value={email}
              onChangeText={setEmail}
              keyboardType="email-address"
              autoCapitalize="none"
              autoComplete="email"
            />
          </View>

          <View style={[styles.inputContainer, { 
            paddingHorizontal: spacing.base 
          }]}>
            <Ionicons 
              name="lock-closed-outline" 
              size={iconSize.medium} 
              color={theme.colors.gray[600]} 
              style={{ marginRight: spacing.sm }}
            />
            <TextInput
              style={[styles.input, { 
                height: Math.max(45, height * 0.06),
                fontSize: fontSize.base
              }]}
              placeholder="Password"
              value={password}
              onChangeText={setPassword}
              secureTextEntry
              autoComplete="password"
            />
          </View>

          <TouchableOpacity 
            style={[
              styles.button, 
              { 
                height: Math.max(45, height * 0.06), 
                marginTop: spacing.base,
                borderRadius: theme.borderRadius.lg
              },
              loading && styles.buttonDisabled
            ]} 
            onPress={handleSignIn}
            disabled={loading}
          >
            {loading ? (
              <ActivityIndicator color={theme.colors.white} />
            ) : (
              <Text style={[styles.buttonText, { fontSize: fontSize.base }]}>
                Log in
              </Text>
            )}
          </TouchableOpacity>

          <TouchableOpacity
            style={[styles.linkButton, { marginTop: spacing.base }]}
            onPress={() => navigation.navigate('SignUp')}
          >
            <Text style={[styles.linkText, { fontSize: fontSize.base }]}>
              Don't have an account? Sign Up
            </Text>
          </TouchableOpacity>
        </View>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: theme.colors.background.secondary,
  },
  content: {
    flex: 1,
    justifyContent: 'center',
  },
  header: {
    alignItems: 'center',
    marginBottom: 0, // We'll use dynamic spacing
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
  form: {
    // Gap is applied inline
  },
  inputContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: theme.colors.background.primary,
    borderRadius: theme.borderRadius.lg,
    borderWidth: 1,
    borderColor: theme.colors.gray[200],
  },
  input: {
    flex: 1,
    color: theme.colors.text.primary,
  },
  button: {
    backgroundColor: theme.colors.accent.teal,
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
}); 