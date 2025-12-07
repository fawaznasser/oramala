import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  Dimensions,
  ActivityIndicator,
  TouchableOpacity,
  SafeAreaView,
  useWindowDimensions,
  Alert,
} from 'react-native';
import { LineChart } from 'react-native-chart-kit';
import { useAuth } from '../context/AuthContext';
import { Ionicons } from '@expo/vector-icons';
import { theme } from '../theme/theme';
import { collection, query, where, orderBy, getDocs, Timestamp, limit } from 'firebase/firestore';
import { db } from '../config/firebase';

type TimeFilter = '24h' | 'week' | 'month';

type AlertData = {
  status: boolean;
  timestamp: any;
  user_id: string;
};

export default function AnalyticsScreen() {
  const { user } = useAuth();
  const [isLoading, setIsLoading] = useState(true);
  const [selectedFilter, setSelectedFilter] = useState<TimeFilter>('24h');
  const [alertData, setAlertData] = useState<AlertData[]>([]);
  const { width, height } = useWindowDimensions();
  
  // Calculate responsive dimensions
  const chartWidth = width - 48;
  const chartHeight = Math.min(height * 0.3, 220); // 30% of screen height or max 220
  const buttonWidth = (width - 48) / 3; // Divide available width by 3 buttons

  useEffect(() => {
    const fetchAlertData = async () => {
      if (!user) {
        console.log('No user authenticated');
        setIsLoading(false);
        return;
      }
      
      try {
        setIsLoading(true);
        const now = new Date();
        let startTime = new Date();
        
        // Set start time based on selected filter
        switch (selectedFilter) {
          case '24h':
            startTime.setHours(now.getHours() - 24);
            break;
          case 'week':
            startTime.setDate(now.getDate() - 7);
            break;
          case 'month':
            startTime.setMonth(now.getMonth() - 1);
            break;
        }
        
        console.log('Fetching status logs for user:', user.uid);
        
        const logsRef = collection(db, 'status_logs');
        const q = query(
          logsRef,
          where('user_id', '==', user.uid),
          limit(100) // Limit to last 100 entries for performance
        );
        
        const querySnapshot = await getDocs(q);
        console.log('Found status logs:', querySnapshot.size);
        
        // Filter and process the data in JavaScript
        const data = querySnapshot.docs
          .map(doc => ({
            status: doc.data().status,
            timestamp: doc.data().timestamp instanceof Timestamp ? 
              doc.data().timestamp.toDate() : 
              new Date(doc.data().timestamp),
            user_id: doc.data().user_id
          }))
          .filter(log => {
            const logDate = log.timestamp;
            return logDate >= startTime && logDate <= now;
          })
          .sort((a, b) => a.timestamp.getTime() - b.timestamp.getTime()) as AlertData[];
        
        console.log('Filtered logs:', data.length);
        setAlertData(data);
      } catch (error) {
        console.error('Error fetching status logs:', error);
        Alert.alert(
          'Error',
          'Unable to fetch status data. Please check your internet connection and try again.'
        );
      } finally {
        setIsLoading(false);
      }
    };
    
    fetchAlertData();
  }, [user, selectedFilter]);

  const processChartData = () => {
    const now = new Date();
    let labels: string[] = [];
    let data: number[] = [];
    
    switch (selectedFilter) {
      case '24h':
        // Group by 4-hour intervals
        for (let i = 0; i < 6; i++) {
          const time = new Date(now);
          time.setHours(now.getHours() - (24 - i * 4));
          labels.push(time.toLocaleTimeString([], { hour: '2-digit' }));
          
          const intervalStart = new Date(time);
          intervalStart.setHours(time.getHours() - 4);
          
          const count = alertData.filter(alert => {
            const alertTime = alert.timestamp;
            return alertTime >= intervalStart && alertTime <= time;
          }).length;
          
          data.push(count);
        }
        break;
        
      case 'week':
        // Group by day
        for (let i = 0; i < 7; i++) {
          const date = new Date(now);
          date.setDate(now.getDate() - (6 - i));
          labels.push(date.toLocaleDateString([], { weekday: 'short' }));
          
          const dayStart = new Date(date);
          dayStart.setHours(0, 0, 0, 0);
          const dayEnd = new Date(date);
          dayEnd.setHours(23, 59, 59, 999);
          
          const count = alertData.filter(alert => {
            const alertTime = alert.timestamp;
            return alertTime >= dayStart && alertTime <= dayEnd;
          }).length;
          
          data.push(count);
        }
        break;
        
      case 'month':
        // Group by week
        for (let i = 0; i < 4; i++) {
          const weekStart = new Date(now);
          weekStart.setDate(now.getDate() - (28 - i * 7));
          labels.push(`Week ${i + 1}`);
          
          const weekEnd = new Date(weekStart);
          weekEnd.setDate(weekStart.getDate() + 6);
          
          const count = alertData.filter(alert => {
            const alertTime = alert.timestamp;
            return alertTime >= weekStart && alertTime <= weekEnd;
          }).length;
          
          data.push(count);
        }
        break;
    }
    
    return {
      labels,
      datasets: [{
        data,
        color: (opacity = 1) => `rgba(155, 107, 255, ${opacity})`,
        strokeWidth: 2
      }]
    };
  };

  const getChartTitle = () => {
    switch (selectedFilter) {
      case '24h':
        return 'Alerts in Last 24 Hours';
      case 'week':
        return 'Alerts in Last Week';
      case 'month':
        return 'Alerts in Last Month';
      default:
        return 'Alerts in Last 24 Hours';
    }
  };

  if (isLoading) {
    return (
      <SafeAreaView style={styles.loadingContainer}>
        <ActivityIndicator size="large" color={theme.colors.accent.teal} />
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <View style={styles.headerContent}>
          <View style={styles.headerTextContainer}>
            <Text style={[styles.headerTitle, { fontSize: width * 0.06 }]}>Health Analytics</Text>
            <Text style={[styles.headerSubtitle, { fontSize: width * 0.04 }]}>Track your alert history</Text>
          </View>
          <View style={[styles.headerIconContainer, { width: width * 0.12, height: width * 0.12 }]}>
            <Ionicons name="analytics-outline" size={width * 0.08} color={theme.colors.accent.teal} />
          </View>
        </View>
      </View>

      <ScrollView style={styles.scrollView}>
        <View style={styles.filterContainer}>
          <TouchableOpacity 
            style={[
              styles.filterButton, 
              selectedFilter === '24h' && styles.filterButtonActive
            ]}
            onPress={() => setSelectedFilter('24h')}
          >
            <Ionicons 
              name="time-outline" 
              size={16} 
              color={selectedFilter === '24h' ? theme.colors.background.primary : theme.colors.text.secondary} 
            />
            <Text style={[styles.filterButtonText, selectedFilter === '24h' && styles.filterButtonTextActive]}>
              24h
            </Text>
          </TouchableOpacity>
          <TouchableOpacity 
            style={[
              styles.filterButton, 
              selectedFilter === 'week' && styles.filterButtonActive
            ]}
            onPress={() => setSelectedFilter('week')}
          >
            <Ionicons 
              name="calendar-outline" 
              size={16} 
              color={selectedFilter === 'week' ? theme.colors.background.primary : theme.colors.text.secondary} 
            />
            <Text style={[styles.filterButtonText, selectedFilter === 'week' && styles.filterButtonTextActive]}>
              Week
            </Text>
          </TouchableOpacity>
          <TouchableOpacity 
            style={[
              styles.filterButton, 
              selectedFilter === 'month' && styles.filterButtonActive
            ]}
            onPress={() => setSelectedFilter('month')}
          >
            <Ionicons 
              name="calendar-number-outline" 
              size={16} 
              color={selectedFilter === 'month' ? theme.colors.background.primary : theme.colors.text.secondary} 
            />
            <Text style={[styles.filterButtonText, selectedFilter === 'month' && styles.filterButtonTextActive]}>
              Month
            </Text>
          </TouchableOpacity>
        </View>

        <View style={styles.chartContainer}>
          <View style={styles.chartHeader}>
            <Text style={[styles.chartTitle, { fontSize: width * 0.045 }]}>{getChartTitle()}</Text>
            <View style={styles.chartLegend}>
              <View style={styles.legendItem}>
                <View style={[styles.legendColor, { backgroundColor: theme.colors.accent.teal }]} />
                <Text style={[styles.legendText, { fontSize: width * 0.035 }]}>Alert Count</Text>
              </View>
            </View>
          </View>
          <View style={styles.chartWrapper}>
            <LineChart
              data={processChartData()}
              width={chartWidth}
              height={chartHeight}
              chartConfig={{
                backgroundColor: theme.colors.background.primary,
                backgroundGradientFrom: theme.colors.background.primary,
                backgroundGradientTo: theme.colors.background.primary,
                decimalPlaces: 0,
                color: (opacity = 1) => `rgba(155, 107, 255, ${opacity})`,
                style: {
                  borderRadius: theme.borderRadius.lg,
                },
                propsForDots: {
                  r: width * 0.015,
                  strokeWidth: '2',
                  stroke: theme.colors.accent.teal,
                },
                propsForLabels: {
                  fontSize: width * 0.03,
                  fill: theme.colors.text.secondary,
                },
              }}
              bezier
              style={styles.chart}
              withInnerLines={false}
              withOuterLines={true}
              withVerticalLines={false}
              withHorizontalLines={true}
              withDots={true}
              withVerticalLabels={true}
              withHorizontalLabels={true}
              withShadow={false}
              segments={4}
            />
          </View>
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
    backgroundColor: theme.colors.background.secondary,
  },
  header: {
    backgroundColor: theme.colors.background.primary,
    padding: 16,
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
    marginBottom: 4,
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
  filterContainer: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    paddingVertical: 12,
    paddingHorizontal: 8,
    backgroundColor: theme.colors.background.primary,
    margin: 12,
    borderRadius: theme.borderRadius.lg,
    ...theme.shadows.base,
  },
  filterButton: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 8,
    paddingHorizontal: 8,
    borderRadius: theme.borderRadius.base,
    backgroundColor: theme.colors.background.secondary,
    marginHorizontal: 4,
    minHeight: 36,
  },
  filterButtonActive: {
    backgroundColor: theme.colors.accent.teal,
  },
  filterButtonText: {
    color: theme.colors.text.secondary,
    fontWeight: theme.typography.fontWeight.medium,
    marginLeft: 4,
    fontSize: 12,
  },
  filterButtonTextActive: {
    color: theme.colors.background.primary,
  },
  chartContainer: {
    backgroundColor: theme.colors.background.primary,
    margin: 12,
    borderRadius: theme.borderRadius.lg,
    padding: 16,
    ...theme.shadows.base,
  },
  chartHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
  },
  chartTitle: {
    fontWeight: theme.typography.fontWeight.bold,
    color: theme.colors.text.primary,
  },
  chartLegend: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  legendItem: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  legendColor: {
    width: 12,
    height: 12,
    borderRadius: theme.borderRadius.full,
    marginRight: 4,
  },
  legendText: {
    color: theme.colors.text.secondary,
  },
  chartWrapper: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 0,
    width: '100%',
  },
  chart: {
    marginVertical: 8,
    borderRadius: theme.borderRadius.lg,
  },
}); 