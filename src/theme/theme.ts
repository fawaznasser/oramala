import { StyleSheet } from 'react-native';

const shadows = {
  sm: {
    shadowColor: '#000',
    shadowOffset: {
      width: 0,
      height: 1,
    },
    shadowOpacity: 0.18,
    shadowRadius: 1.0,
    elevation: 1,
  },
  base: {
    shadowColor: '#000',
    shadowOffset: {
      width: 0,
      height: 2,
    },
    shadowOpacity: 0.25,
    shadowRadius: 3.84,
    elevation: 5,
  },
  lg: {
    shadowColor: '#000',
    shadowOffset: {
      width: 0,
      height: 4,
    },
    shadowOpacity: 0.30,
    shadowRadius: 4.65,
    elevation: 8,
  },
};

export const theme = {
  colors: {
    primary: '#9B6BFF', // Soft purple - trustworthy and professional
    primaryDark: '#7B4BDF',
    secondary: '#9B6BFF', // Changed from green to purple
    success: '#50E3C2', // Mint green - clean and fresh
    danger: '#FF6B6B', // Soft red - less harsh than pure red
    warning: '#FFD93D', // Warm yellow - friendly and approachable
    info: '#B08CFF', // Light purple - calm and peaceful
    light: '#F5F0FF', // Very light purple tint
    dark: '#2C1E50', // Deep purple-gray
    white: '#ffffff',
    black: '#000000',
    gray: {
      100: '#F5F0FF',
      200: '#E8E0FE',
      300: '#D1C3FF',
      400: '#B8A4FF',
      500: '#9F88FF',
      600: '#7B6FFF',
      700: '#5A4FFF',
      800: '#3B2FFF',
      900: '#1E0FFF',
    },
    background: {
      primary: '#ffffff',
      secondary: '#F5F0FF',
      tertiary: '#E8E0FE',
    },
    text: {
      primary: '#2C1E50',
      secondary: '#7B6FFF',
      light: '#F5F0FF',
    },
    accent: {
      purple: '#9B6BFF', // Soft purple - calming
      teal: '#9B6BFF', // Changed from teal to purple
      coral: '#FF8A8A', // Soft coral - warm
    },
  },
  typography: {
    fontFamily: {
      regular: 'System',
      medium: 'System',
      bold: 'System',
    },
    fontSize: {
      xs: 12,
      sm: 14,
      base: 16,
      lg: 18,
      xl: 20,
      '2xl': 24,
      '3xl': 28,
      '4xl': 32,
    },
    fontWeight: {
      regular: '400',
      medium: '500',
      semibold: '600',
      bold: '700',
    },
  },
  spacing: {
    xs: 4,
    sm: 8,
    base: 16,
    lg: 24,
    xl: 32,
    '2xl': 48,
  },
  borderRadius: {
    sm: 4,
    base: 8,
    lg: 12,
    xl: 16,
    full: 9999,
  },
  shadows,
  components: {
    button: {
      primary: {
        backgroundColor: '#9B6BFF',
        color: '#ffffff',
        paddingVertical: 12,
        paddingHorizontal: 24,
        borderRadius: 8,
        fontSize: 16,
        fontWeight: '600',
      },
      secondary: {
        backgroundColor: '#9B6BFF', // Changed from green to purple
        color: '#ffffff',
        paddingVertical: 12,
        paddingHorizontal: 24,
        borderRadius: 8,
        fontSize: 16,
        fontWeight: '600',
      },
    },
    card: {
      backgroundColor: '#ffffff',
      borderRadius: 12,
      padding: 16,
      marginBottom: 16,
      ...shadows.base,
    },
    input: {
      backgroundColor: '#ffffff',
      borderWidth: 1,
      borderColor: '#D1C3FF',
      borderRadius: 8,
      padding: 12,
      fontSize: 16,
    },
  },
} as const; 