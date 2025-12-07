import React from 'react';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { View, Text, StyleSheet, Platform } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { theme } from '../theme/theme';

import DashboardScreen from '../screens/DashboardScreen';
import DocumentUploadScreen from '../screens/DocumentUploadScreen';
import AnalyticsScreen from '../screens/AnalyticsScreen';
import ProfileScreen from '../screens/ProfileScreen';

const Tab = createBottomTabNavigator();

const TabBarIcon = ({ name, focused, color }: { name: string; focused: boolean; color: string }) => {
  return (
    <View style={[
      styles.iconContainer,
      focused && styles.iconContainerActive
    ]}>
      <Ionicons
        name={name as any}
        size={24}
        color={focused ? theme.colors.background.primary : color}
      />
      {focused && <View style={styles.activeIndicator} />}
    </View>
  );
};

const TabBarLabel = ({ focused, children }: { focused: boolean; children: string }) => (
  <Text style={[
    styles.tabLabel,
    focused && styles.tabLabelActive
  ]}>
    {children}
  </Text>
);

export default function TabNavigator() {
  return (
    <Tab.Navigator
      screenOptions={{
        tabBarStyle: styles.tabBar,
        tabBarBackground: () => (
          <View style={styles.tabBarBackground} />
        ),
        tabBarActiveTintColor: theme.colors.accent.teal,
        tabBarInactiveTintColor: theme.colors.gray[600],
        tabBarShowLabel: true,
        headerShown: false,
        tabBarHideOnKeyboard: true,
        tabBarItemStyle: styles.tabBarItem,
        tabBarIcon: ({ focused, color }: { focused: boolean; color: string }) => (
          <TabBarIcon name="default" focused={focused} color={color} />
        ),
        tabBarLabel: ({ focused, children }: { focused: boolean; children: string }) => (
          <TabBarLabel focused={focused}>{children}</TabBarLabel>
        ),
      }}
    >
      <Tab.Screen
        name="Dashboard"
        component={DashboardScreen}
        options={{
          tabBarIcon: ({ focused, color }) => (
            <TabBarIcon name="medical-outline" focused={focused} color={color} />
          ),
        }}
      />
      <Tab.Screen
        name="Documents"
        component={DocumentUploadScreen}
        options={{
          tabBarIcon: ({ focused, color }) => (
            <TabBarIcon name="document-text-outline" focused={focused} color={color} />
          ),
        }}
      />
      <Tab.Screen
        name="Analytics"
        component={AnalyticsScreen}
        options={{
          tabBarIcon: ({ focused, color }) => (
            <TabBarIcon name="analytics-outline" focused={focused} color={color} />
          ),
        }}
      />
      <Tab.Screen
        name="Profile"
        component={ProfileScreen}
        options={{
          tabBarIcon: ({ focused, color }) => (
            <TabBarIcon name="person-outline" focused={focused} color={color} />
          ),
        }}
      />
    </Tab.Navigator>
  );
}

const styles = StyleSheet.create({
  tabBar: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    height: Platform.OS === 'ios' ? 88 : 68,
    paddingBottom: Platform.OS === 'ios' ? 28 : 8,
    backgroundColor: 'transparent',
    borderTopWidth: 0,
    ...theme.shadows.lg,
  },
  tabBarBackground: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: theme.colors.background.primary,
    borderTopLeftRadius: theme.borderRadius.xl,
    borderTopRightRadius: theme.borderRadius.xl,
  },
  tabBarItem: {
    height: '100%',
    paddingVertical: 8,
  },
  iconContainer: {
    width: 48,
    height: 48,
    borderRadius: theme.borderRadius.full,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: 'transparent',
  },
  iconContainerActive: {
    backgroundColor: theme.colors.accent.teal + '20',
  },
  activeIndicator: {
    position: 'absolute',
    bottom: -8,
    width: 4,
    height: 4,
    borderRadius: theme.borderRadius.full,
    backgroundColor: theme.colors.accent.teal,
  },
  tabLabel: {
    fontSize: theme.typography.fontSize.sm,
    color: theme.colors.text.secondary,
    marginTop: 4,
  },
  tabLabelActive: {
    color: theme.colors.accent.teal,
    fontWeight: theme.typography.fontWeight.medium,
  },
}); 