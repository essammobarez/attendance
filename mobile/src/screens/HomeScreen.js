import React, { useState, useEffect, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  RefreshControl,
  Alert,
  ActivityIndicator,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import * as Location from 'expo-location';
import { useAuth } from '../../App';
import api from '../services/api';

export default function HomeScreen() {
  const { user } = useAuth();
  const [todayStatus, setTodayStatus] = useState(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [checkingIn, setCheckingIn] = useState(false);
  const [checkingOut, setCheckingOut] = useState(false);

  const fetchTodayStatus = useCallback(async () => {
    try {
      const response = await api.get('/attendance/today');
      setTodayStatus(response.data.data);
    } catch (error) {
      console.error('Failed to fetch status:', error);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    fetchTodayStatus();
  }, [fetchTodayStatus]);

  const onRefresh = () => {
    setRefreshing(true);
    fetchTodayStatus();
  };

  const getLocation = async () => {
    try {
      const { status } = await Location.requestForegroundPermissionsAsync();
      if (status !== 'granted') {
        return null;
      }
      const location = await Location.getCurrentPositionAsync({});
      return {
        latitude: location.coords.latitude,
        longitude: location.coords.longitude,
      };
    } catch (error) {
      return null;
    }
  };

  const handleCheckIn = async () => {
    setCheckingIn(true);
    try {
      const location = await getLocation();
      const response = await api.post('/attendance/check-in', location || {});
      setTodayStatus(prev => ({
        ...prev,
        attendance: response.data.data,
        canCheckIn: false,
        canCheckOut: true,
      }));
      Alert.alert('Success', response.data.message);
    } catch (error) {
      Alert.alert('Error', error.response?.data?.message || 'Check-in failed');
    } finally {
      setCheckingIn(false);
    }
  };

  const handleCheckOut = async () => {
    setCheckingOut(true);
    try {
      const location = await getLocation();
      const response = await api.post('/attendance/check-out', location || {});
      setTodayStatus(prev => ({
        ...prev,
        attendance: response.data.data,
        canCheckIn: false,
        canCheckOut: false,
      }));
      Alert.alert('Success', response.data.message);
    } catch (error) {
      Alert.alert('Error', error.response?.data?.message || 'Check-out failed');
    } finally {
      setCheckingOut(false);
    }
  };

  const formatTime = (dateString) => {
    if (!dateString) return '--:--';
    return new Date(dateString).toLocaleTimeString('en-US', {
      hour: '2-digit',
      minute: '2-digit',
    });
  };

  const formatDate = (date = new Date()) => {
    return date.toLocaleDateString('en-US', {
      weekday: 'long',
      year: 'numeric',
      month: 'long',
      day: 'numeric',
    });
  };

  if (loading) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color="#0ea5e9" />
      </View>
    );
  }

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={styles.content}
      refreshControl={
        <RefreshControl
          refreshing={refreshing}
          onRefresh={onRefresh}
          tintColor="#0ea5e9"
          colors={['#0ea5e9']}
        />
      }
    >
      {/* Welcome Card */}
      <View style={styles.welcomeCard}>
        <View style={styles.welcomeHeader}>
          <View style={styles.avatar}>
            <Text style={styles.avatarText}>
              {user?.employee?.firstName?.[0]}{user?.employee?.lastName?.[0]}
            </Text>
          </View>
          <View style={styles.welcomeInfo}>
            <Text style={styles.welcomeText}>Welcome back,</Text>
            <Text style={styles.userName}>
              {user?.employee?.firstName} {user?.employee?.lastName}
            </Text>
            <Text style={styles.userPosition}>{user?.employee?.position}</Text>
          </View>
        </View>
      </View>

      {/* Today's Date */}
      <View style={styles.dateCard}>
        <Ionicons name="calendar" size={20} color="#0ea5e9" />
        <Text style={styles.dateText}>{formatDate()}</Text>
      </View>

      {/* Attendance Status Card */}
      <View style={styles.statusCard}>
        <Text style={styles.cardTitle}>Today's Attendance</Text>
        
        {todayStatus?.attendance ? (
          <View style={styles.statusDetails}>
            <View style={styles.statusItem}>
              <View style={[styles.statusDot, { backgroundColor: '#10b981' }]} />
              <Text style={styles.statusLabel}>Check In</Text>
              <Text style={styles.statusValue}>
                {formatTime(todayStatus.attendance.checkIn)}
              </Text>
            </View>
            <View style={styles.statusItem}>
              <View style={[styles.statusDot, { backgroundColor: '#f43f5e' }]} />
              <Text style={styles.statusLabel}>Check Out</Text>
              <Text style={styles.statusValue}>
                {formatTime(todayStatus.attendance.checkOut)}
              </Text>
            </View>
            {todayStatus.attendance.workHours && (
              <View style={styles.statusItem}>
                <View style={[styles.statusDot, { backgroundColor: '#0ea5e9' }]} />
                <Text style={styles.statusLabel}>Work Hours</Text>
                <Text style={styles.statusValue}>
                  {todayStatus.attendance.workHours.toFixed(2)}h
                </Text>
              </View>
            )}
            <View style={styles.statusBadge}>
              <Text style={[
                styles.statusBadgeText,
                todayStatus.attendance.status === 'PRESENT' && styles.statusPresent,
                todayStatus.attendance.status === 'LATE' && styles.statusLate,
              ]}>
                {todayStatus.attendance.status}
              </Text>
            </View>
          </View>
        ) : (
          <Text style={styles.noRecordText}>No attendance record yet</Text>
        )}
      </View>

      {/* Action Buttons */}
      <View style={styles.actionButtons}>
        {todayStatus?.canCheckIn && (
          <TouchableOpacity
            style={[styles.actionButton, styles.checkInButton]}
            onPress={handleCheckIn}
            disabled={checkingIn}
          >
            {checkingIn ? (
              <ActivityIndicator color="#fff" />
            ) : (
              <>
                <Ionicons name="log-in" size={24} color="#fff" />
                <Text style={styles.actionButtonText}>Check In</Text>
              </>
            )}
          </TouchableOpacity>
        )}
        
        {todayStatus?.canCheckOut && (
          <TouchableOpacity
            style={[styles.actionButton, styles.checkOutButton]}
            onPress={handleCheckOut}
            disabled={checkingOut}
          >
            {checkingOut ? (
              <ActivityIndicator color="#fff" />
            ) : (
              <>
                <Ionicons name="log-out" size={24} color="#fff" />
                <Text style={styles.actionButtonText}>Check Out</Text>
              </>
            )}
          </TouchableOpacity>
        )}

        {!todayStatus?.canCheckIn && !todayStatus?.canCheckOut && todayStatus?.attendance && (
          <View style={styles.completedCard}>
            <Ionicons name="checkmark-circle" size={48} color="#10b981" />
            <Text style={styles.completedText}>Completed for today!</Text>
          </View>
        )}
      </View>

      {/* Quick Stats */}
      <View style={styles.statsGrid}>
        <View style={styles.statCard}>
          <Ionicons name="time-outline" size={24} color="#0ea5e9" />
          <Text style={styles.statValue}>
            {todayStatus?.attendance?.workHours?.toFixed(1) || '0'}h
          </Text>
          <Text style={styles.statLabel}>Today</Text>
        </View>
        <View style={styles.statCard}>
          <Ionicons name="calendar-outline" size={24} color="#10b981" />
          <Text style={styles.statValue}>
            {todayStatus?.attendance?.overtime?.toFixed(1) || '0'}h
          </Text>
          <Text style={styles.statLabel}>Overtime</Text>
        </View>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#111827',
  },
  content: {
    padding: 16,
    paddingBottom: 32,
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#111827',
  },
  welcomeCard: {
    backgroundColor: '#1e293b',
    borderRadius: 16,
    padding: 20,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: '#334155',
  },
  welcomeHeader: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  avatar: {
    width: 60,
    height: 60,
    borderRadius: 16,
    backgroundColor: '#0ea5e9',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 16,
  },
  avatarText: {
    color: '#fff',
    fontSize: 20,
    fontWeight: '700',
  },
  welcomeInfo: {
    flex: 1,
  },
  welcomeText: {
    color: '#64748b',
    fontSize: 14,
  },
  userName: {
    color: '#f1f5f9',
    fontSize: 20,
    fontWeight: '700',
    marginTop: 4,
  },
  userPosition: {
    color: '#94a3b8',
    fontSize: 14,
    marginTop: 2,
  },
  dateCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#1e293b',
    borderRadius: 12,
    padding: 16,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: '#334155',
    gap: 12,
  },
  dateText: {
    color: '#f1f5f9',
    fontSize: 16,
    fontWeight: '500',
  },
  statusCard: {
    backgroundColor: '#1e293b',
    borderRadius: 16,
    padding: 20,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: '#334155',
  },
  cardTitle: {
    color: '#f1f5f9',
    fontSize: 18,
    fontWeight: '600',
    marginBottom: 16,
  },
  statusDetails: {
    gap: 12,
  },
  statusItem: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  statusDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    marginRight: 12,
  },
  statusLabel: {
    color: '#94a3b8',
    fontSize: 14,
    flex: 1,
  },
  statusValue: {
    color: '#f1f5f9',
    fontSize: 16,
    fontWeight: '600',
  },
  statusBadge: {
    marginTop: 8,
    alignSelf: 'flex-start',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 8,
    backgroundColor: 'rgba(16, 185, 129, 0.2)',
    borderWidth: 1,
    borderColor: 'rgba(16, 185, 129, 0.3)',
  },
  statusBadgeText: {
    color: '#10b981',
    fontSize: 12,
    fontWeight: '600',
  },
  statusPresent: {
    color: '#10b981',
  },
  statusLate: {
    color: '#f59e0b',
  },
  noRecordText: {
    color: '#64748b',
    fontSize: 14,
    textAlign: 'center',
    paddingVertical: 20,
  },
  actionButtons: {
    marginBottom: 16,
  },
  actionButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 18,
    borderRadius: 16,
    gap: 12,
    marginBottom: 12,
  },
  checkInButton: {
    backgroundColor: '#10b981',
    shadowColor: '#10b981',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 4,
  },
  checkOutButton: {
    backgroundColor: '#f43f5e',
    shadowColor: '#f43f5e',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 4,
  },
  actionButtonText: {
    color: '#fff',
    fontSize: 18,
    fontWeight: '600',
  },
  completedCard: {
    backgroundColor: 'rgba(16, 185, 129, 0.1)',
    borderRadius: 16,
    padding: 24,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: 'rgba(16, 185, 129, 0.2)',
  },
  completedText: {
    color: '#10b981',
    fontSize: 16,
    fontWeight: '600',
    marginTop: 12,
  },
  statsGrid: {
    flexDirection: 'row',
    gap: 12,
  },
  statCard: {
    flex: 1,
    backgroundColor: '#1e293b',
    borderRadius: 16,
    padding: 20,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#334155',
  },
  statValue: {
    color: '#f1f5f9',
    fontSize: 24,
    fontWeight: '700',
    marginTop: 8,
  },
  statLabel: {
    color: '#64748b',
    fontSize: 12,
    marginTop: 4,
  },
});

