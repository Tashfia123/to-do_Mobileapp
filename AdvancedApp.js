import React, { useState, useEffect, useRef } from 'react';
import {
  StyleSheet,
  Text,
  View,
  TextInput,
  TouchableOpacity,
  FlatList,
  Alert,
  KeyboardAvoidingView,
  Platform,
  SafeAreaView,
  Modal,
  ScrollView,
  Switch,
  Animated,
  PanGestureHandler,
  State,
  Dimensions,
} from 'react-native';
import { StatusBar } from 'expo-status-bar';
import * as Notifications from 'expo-notifications';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import * as Speech from 'expo-speech-to-text';
import { LineChart, BarChart } from 'react-native-chart-kit';

// Configure notifications
Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowAlert: true,
    shouldPlaySound: true,
    shouldSetBadge: false,
  }),
});

const PRIORITIES = [
  { label: 'Low', value: 'low', color: '#4CAF50' },
  { label: 'Medium', value: 'medium', color: '#FF9800' },
  { label: 'High', value: 'high', color: '#F44336' },
  { label: 'Urgent', value: 'urgent', color: '#9C27B0' },
];

const CATEGORIES = [
  { label: 'Work', value: 'work', color: '#2196F3' },
  { label: 'Personal', value: 'personal', color: '#4CAF50' },
  { label: 'School', value: 'school', color: '#FF9800' },
  { label: 'Health', value: 'health', color: '#E91E63' },
  { label: 'Shopping', value: 'shopping', color: '#9C27B0' },
  { label: 'Other', value: 'other', color: '#607D8B' },
];

const RECURRING_OPTIONS = [
  { label: 'None', value: 'none' },
  { label: 'Daily', value: 'daily' },
  { label: 'Weekly', value: 'weekly' },
  { label: 'Monthly', value: 'monthly' },
  { label: 'Yearly', value: 'yearly' },
];

const { width: screenWidth } = Dimensions.get('window');

export default function AdvancedApp() {
  const [tasks, setTasks] = useState([]);
  const [modalVisible, setModalVisible] = useState(false);
  const [editingTask, setEditingTask] = useState(null);
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [category, setCategory] = useState('personal');
  const [priority, setPriority] = useState('medium');
  const [tags, setTags] = useState('');
  const [dueDate, setDueDate] = useState('');
  const [dueTime, setDueTime] = useState('');
  const [enableReminder, setEnableReminder] = useState(false);
  const [reminderTime, setReminderTime] = useState('15');
  const [recurring, setRecurring] = useState('none');
  const [subtasks, setSubtasks] = useState([]);
  const [newSubtask, setNewSubtask] = useState('');
  const [filterCategory, setFilterCategory] = useState('all');
  const [filterPriority, setFilterPriority] = useState('all');
  const [showFilters, setShowFilters] = useState(false);
  const [darkMode, setDarkMode] = useState(false);
  const [draggedTask, setDraggedTask] = useState(null);
  const [progressAnimation] = useState(new Animated.Value(0));
  
  // Advanced features
  const [currentView, setCurrentView] = useState('list'); // 'list', 'calendar', 'stats'
  const [searchQuery, setSearchQuery] = useState('');
  const [isListening, setIsListening] = useState(false);
  const [voiceText, setVoiceText] = useState('');
  const [selectedDate, setSelectedDate] = useState(new Date());
  const [calendarTasks, setCalendarTasks] = useState({});
  const [productivityStats, setProductivityStats] = useState({
    daily: [],
    weekly: [],
    monthly: [],
  });

  // Theme colors
  const theme = {
    light: {
      background: '#f8f9fa',
      surface: '#ffffff',
      primary: '#4CAF50',
      secondary: '#2196F3',
      text: '#212529',
      textSecondary: '#6c757d',
      border: '#dee2e6',
      shadow: '#000000',
      card: '#ffffff',
      overlay: 'rgba(0, 0, 0, 0.5)',
    },
    dark: {
      background: '#121212',
      surface: '#1e1e1e',
      primary: '#4CAF50',
      secondary: '#2196F3',
      text: '#ffffff',
      textSecondary: '#b0b0b0',
      border: '#333333',
      shadow: '#000000',
      card: '#2d2d2d',
      overlay: 'rgba(0, 0, 0, 0.7)',
    },
  };

  const colors = darkMode ? theme.dark : theme.light;

  useEffect(() => {
    requestNotificationPermissions();
    animateProgress();
    updateCalendarTasks();
    updateProductivityStats();
  }, [tasks]);

  const animateProgress = () => {
    const completedTasks = tasks.filter(task => task.completed).length;
    const totalTasks = tasks.length;
    const progress = totalTasks > 0 ? completedTasks / totalTasks : 0;
    
    Animated.timing(progressAnimation, {
      toValue: progress,
      duration: 800,
      useNativeDriver: false,
    }).start();
  };

  const updateCalendarTasks = () => {
    const calendar = {};
    tasks.forEach(task => {
      if (task.dueDate) {
        const dateKey = task.dueDate;
        if (!calendar[dateKey]) {
          calendar[dateKey] = [];
        }
        calendar[dateKey].push(task);
      }
    });
    setCalendarTasks(calendar);
  };

  const updateProductivityStats = () => {
    const now = new Date();
    const daily = [];
    const weekly = [];
    const monthly = [];

    // Generate last 7 days data
    for (let i = 6; i >= 0; i--) {
      const date = new Date(now);
      date.setDate(date.getDate() - i);
      const dateStr = date.toISOString().split('T')[0];
      const dayTasks = tasks.filter(task => 
        task.createdAt && task.createdAt.startsWith(dateStr)
      );
      const completed = dayTasks.filter(task => task.completed).length;
      daily.push({
        date: date.toLocaleDateString('en-US', { weekday: 'short' }),
        completed,
        total: dayTasks.length,
      });
    }

    // Generate last 4 weeks data
    for (let i = 3; i >= 0; i--) {
      const weekStart = new Date(now);
      weekStart.setDate(weekStart.getDate() - (i * 7));
      const weekEnd = new Date(weekStart);
      weekEnd.setDate(weekEnd.getDate() + 6);
      
      const weekTasks = tasks.filter(task => {
        const taskDate = new Date(task.createdAt);
        return taskDate >= weekStart && taskDate <= weekEnd;
      });
      const completed = weekTasks.filter(task => task.completed).length;
      weekly.push({
        week: `Week ${4 - i}`,
        completed,
        total: weekTasks.length,
      });
    }

    setProductivityStats({ daily, weekly, monthly });
  };

  const requestNotificationPermissions = async () => {
    const { status } = await Notifications.requestPermissionsAsync();
    if (status !== 'granted') {
      Alert.alert('Permission needed', 'Please enable notifications to receive reminders.');
    }
  };

  const startVoiceInput = async () => {
    try {
      setIsListening(true);
      const { granted } = await Speech.requestPermissionsAsync();
      if (!granted) {
        Alert.alert('Permission needed', 'Please enable microphone access for voice input.');
        setIsListening(false);
        return;
      }

      Speech.startListening({
        onResult: (result) => {
          setVoiceText(result.text);
        },
        onError: (error) => {
          console.log('Voice input error:', error);
          setIsListening(false);
        },
      });
    } catch (error) {
      console.log('Voice input error:', error);
      setIsListening(false);
    }
  };

  const stopVoiceInput = () => {
    Speech.stopListening();
    setIsListening(false);
    if (voiceText.trim()) {
      setTitle(voiceText);
      setVoiceText('');
    }
  };

  const getSearchResults = () => {
    if (!searchQuery.trim()) return tasks;
    
    const query = searchQuery.toLowerCase();
    return tasks.filter(task => 
      task.title.toLowerCase().includes(query) ||
      task.description?.toLowerCase().includes(query) ||
      task.tags?.toLowerCase().includes(query) ||
      task.category.toLowerCase().includes(query)
    );
  };

  const renderCalendarView = () => {
    const currentMonth = selectedDate.getMonth();
    const currentYear = selectedDate.getFullYear();
    const daysInMonth = new Date(currentYear, currentMonth + 1, 0).getDate();
    const firstDayOfMonth = new Date(currentYear, currentMonth, 1).getDay();
    
    const calendarDays = [];
    const monthNames = [
      'January', 'February', 'March', 'April', 'May', 'June',
      'July', 'August', 'September', 'October', 'November', 'December'
    ];

    // Add empty cells for days before the first day of the month
    for (let i = 0; i < firstDayOfMonth; i++) {
      calendarDays.push(<View key={`empty-${i}`} style={styles.calendarDay} />);
    }

    // Add days of the month
    for (let day = 1; day <= daysInMonth; day++) {
      const dateKey = `${currentYear}-${String(currentMonth + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
      const dayTasks = calendarTasks[dateKey] || [];
      const hasTasks = dayTasks.length > 0;
      const isToday = dateKey === new Date().toISOString().split('T')[0];

      calendarDays.push(
        <TouchableOpacity
          key={day}
          style={[
            styles.calendarDay,
            isToday && styles.today,
            hasTasks && styles.hasTasks,
          ]}
          onPress={() => {
            if (hasTasks) {
              setSelectedDate(new Date(currentYear, currentMonth, day));
              setCurrentView('list');
            }
          }}
        >
          <Text style={[styles.calendarDayText, { color: colors.text }]}>
            {day}
          </Text>
          {hasTasks && (
            <View style={styles.taskIndicator}>
              <Text style={styles.taskIndicatorText}>{dayTasks.length}</Text>
            </View>
          )}
        </TouchableOpacity>
      );
    }

    return (
      <View style={styles.calendarContainer}>
        <View style={styles.calendarHeader}>
          <TouchableOpacity
            onPress={() => {
              const newDate = new Date(selectedDate);
              newDate.setMonth(newDate.getMonth() - 1);
              setSelectedDate(newDate);
            }}
          >
            <Text style={[styles.calendarNavButton, { color: colors.primary }]}>‹</Text>
          </TouchableOpacity>
          <Text style={[styles.calendarTitle, { color: colors.text }]}>
            {monthNames[currentMonth]} {currentYear}
          </Text>
          <TouchableOpacity
            onPress={() => {
              const newDate = new Date(selectedDate);
              newDate.setMonth(newDate.getMonth() + 1);
              setSelectedDate(newDate);
            }}
          >
            <Text style={[styles.calendarNavButton, { color: colors.primary }]}>›</Text>
          </TouchableOpacity>
        </View>
        
        <View style={styles.calendarWeekdays}>
          {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map(day => (
            <Text key={day} style={[styles.weekdayText, { color: colors.textSecondary }]}>
              {day}
            </Text>
          ))}
        </View>
        
        <View style={styles.calendarGrid}>
          {calendarDays}
        </View>
      </View>
    );
  };

  const renderStatsView = () => {
    const chartConfig = {
      backgroundColor: colors.surface,
      backgroundGradientFrom: colors.surface,
      backgroundGradientTo: colors.surface,
      decimalPlaces: 0,
      color: (opacity = 1) => `rgba(76, 175, 80, ${opacity})`,
      labelColor: (opacity = 1) => colors.text,
      style: {
        borderRadius: 16,
      },
      propsForDots: {
        r: '6',
        strokeWidth: '2',
        stroke: colors.primary,
      },
    };

    return (
      <ScrollView style={styles.statsContainer}>
        <View style={[styles.statsCard, { backgroundColor: colors.card }]}>
          <Text style={[styles.statsTitle, { color: colors.text }]}>Daily Progress (Last 7 Days)</Text>
          <LineChart
            data={{
              labels: productivityStats.daily.map(d => d.date),
              datasets: [{
                data: productivityStats.daily.map(d => d.completed),
              }],
            }}
            width={screenWidth - 40}
            height={220}
            chartConfig={chartConfig}
            bezier
            style={styles.chart}
          />
        </View>

        <View style={[styles.statsCard, { backgroundColor: colors.card }]}>
          <Text style={[styles.statsTitle, { color: colors.text }]}>Weekly Summary</Text>
          <BarChart
            data={{
              labels: productivityStats.weekly.map(w => w.week),
              datasets: [{
                data: productivityStats.weekly.map(w => w.completed),
              }],
            }}
            width={screenWidth - 40}
            height={220}
            chartConfig={chartConfig}
            style={styles.chart}
          />
        </View>

        <View style={[styles.statsCard, { backgroundColor: colors.card }]}>
          <Text style={[styles.statsTitle, { color: colors.text }]}>Productivity Summary</Text>
          <View style={styles.statsSummary}>
            <View style={styles.statItem}>
              <Text style={[styles.statNumber, { color: colors.primary }]}>
                {tasks.filter(t => t.completed).length}
              </Text>
              <Text style={[styles.statLabel, { color: colors.textSecondary }]}>Completed</Text>
            </View>
            <View style={styles.statItem}>
              <Text style={[styles.statNumber, { color: colors.secondary }]}>
                {tasks.length}
              </Text>
              <Text style={[styles.statLabel, { color: colors.textSecondary }]}>Total</Text>
            </View>
            <View style={styles.statItem}>
              <Text style={[styles.statNumber, { color: '#FF9800' }]}>
                {Math.round((tasks.filter(t => t.completed).length / Math.max(tasks.length, 1)) * 100)}%
              </Text>
              <Text style={[styles.statLabel, { color: colors.textSecondary }]}>Success Rate</Text>
            </View>
          </View>
        </View>
      </ScrollView>
    );
  };

  const renderSearchBar = () => (
    <View style={[styles.searchContainer, { backgroundColor: colors.card }]}>
      <TextInput
        style={[styles.searchInput, { color: colors.text, backgroundColor: colors.surface }]}
        placeholder="Search tasks..."
        placeholderTextColor={colors.textSecondary}
        value={searchQuery}
        onChangeText={setSearchQuery}
      />
      <TouchableOpacity
        style={[styles.voiceButton, { backgroundColor: isListening ? '#ff6b6b' : colors.primary }]}
        onPress={isListening ? stopVoiceInput : startVoiceInput}
      >
        <Text style={styles.voiceButtonText}>
          {isListening ? '⏹️' : '🎤'}
        </Text>
      </TouchableOpacity>
    </View>
  );

  const renderViewTabs = () => (
    <View style={[styles.tabContainer, { backgroundColor: colors.card }]}>
      <TouchableOpacity
        style={[styles.tab, currentView === 'list' && { backgroundColor: colors.primary }]}
        onPress={() => setCurrentView('list')}
      >
        <Text style={[styles.tabText, { color: currentView === 'list' ? '#fff' : colors.text }]}>
          📋 List
        </Text>
      </TouchableOpacity>
      <TouchableOpacity
        style={[styles.tab, currentView === 'calendar' && { backgroundColor: colors.primary }]}
        onPress={() => setCurrentView('calendar')}
      >
        <Text style={[styles.tabText, { color: currentView === 'calendar' ? '#fff' : colors.text }]}>
          📅 Calendar
        </Text>
      </TouchableOpacity>
      <TouchableOpacity
        style={[styles.tab, currentView === 'stats' && { backgroundColor: colors.primary }]}
        onPress={() => setCurrentView('stats')}
      >
        <Text style={[styles.tabText, { color: currentView === 'stats' ? '#fff' : colors.text }]}>
          📊 Stats
        </Text>
      </TouchableOpacity>
    </View>
  );

  // ... rest of the existing functions (scheduleNotification, resetForm, openModal, etc.)
  // ... existing renderTask function and other components

  const filteredTasks = getSearchResults();
  const pendingTasks = filteredTasks.filter(task => !task.completed);
  const completedTasks = filteredTasks.filter(task => task.completed);
  const overdueTasks = filteredTasks.filter(task => isOverdue(task));
  const totalProgress = tasks.length > 0 ? completedTasks.length / tasks.length : 0;

  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <SafeAreaView style={[styles.container, { backgroundColor: colors.background }]}>
        <StatusBar style={darkMode ? 'light' : 'dark'} />
        <KeyboardAvoidingView
          behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
          style={styles.container}
        >
          <View style={[styles.header, { backgroundColor: colors.surface, borderBottomColor: colors.border }]}>
            <View style={styles.headerTop}>
              <Text style={[styles.title, { color: colors.text }]}>Advanced Todo</Text>
              <TouchableOpacity
                style={[styles.themeToggle, { backgroundColor: colors.border }]}
                onPress={() => setDarkMode(!darkMode)}
              >
                <Text style={[styles.themeToggleText, { color: colors.text }]}>
                  {darkMode ? '☀️' : '🌙'}
                </Text>
              </TouchableOpacity>
            </View>

            {renderViewTabs()}
            {renderSearchBar()}

            {currentView === 'list' && (
              <>
                <View style={styles.progressContainer}>
                  <View style={styles.progressInfo}>
                    <Text style={[styles.progressText, { color: colors.text }]}>
                      Progress: {Math.round(totalProgress * 100)}%
                    </Text>
                    <Text style={[styles.statsText, { color: colors.textSecondary }]}>
                      {pendingTasks.length} pending • {completedTasks.length} completed
                    </Text>
                  </View>
                  <View style={[styles.progressBar, { backgroundColor: colors.border }]}>
                    <Animated.View
                      style={[
                        styles.progressFill,
                        {
                          backgroundColor: colors.primary,
                          width: progressAnimation.interpolate({
                            inputRange: [0, 1],
                            outputRange: ['0%', `${totalProgress * 100}%`],
                          }),
                        },
                      ]}
                    />
                  </View>
                </View>

                {overdueTasks.length > 0 && (
                  <View style={styles.overdueContainer}>
                    <Text style={styles.overdueCount}>
                      ⚠️ {overdueTasks.length} overdue tasks
                    </Text>
                  </View>
                )}
              </>
            )}

            {currentView === 'calendar' && renderCalendarView()}
            {currentView === 'stats' && renderStatsView()}
          </View>

          {currentView === 'list' && (
            <FlatList
              data={filteredTasks}
              renderItem={renderTask}
              keyExtractor={(item) => item.id}
              style={styles.list}
              showsVerticalScrollIndicator={false}
            />
          )}

          <TouchableOpacity 
            style={[styles.fab, { backgroundColor: colors.primary }]} 
            onPress={() => openModal()}
          >
            <Text style={styles.fabText}>+</Text>
          </TouchableOpacity>

          {/* Task Modal with voice input */}
          <Modal
            animationType="slide"
            transparent={true}
            visible={modalVisible}
            onRequestClose={() => setModalVisible(false)}
          >
            <View style={[styles.modalOverlay, { backgroundColor: colors.overlay }]}>
              <View style={[styles.modalContent, { backgroundColor: colors.surface }]}>
                <View style={[styles.modalHeader, { borderBottomColor: colors.border }]}>
                  <Text style={[styles.modalTitle, { color: colors.text }]}>
                    {editingTask ? 'Edit Task' : 'New Task'}
                  </Text>
                  <TouchableOpacity
                    onPress={() => setModalVisible(false)}
                    style={[styles.closeButton, { backgroundColor: colors.border }]}
                  >
                    <Text style={[styles.closeButtonText, { color: colors.textSecondary }]}>×</Text>
                  </TouchableOpacity>
                </View>

                <ScrollView style={styles.modalBody}>
                  <Text style={[styles.inputLabel, { color: colors.text }]}>Title *</Text>
                  <View style={styles.titleInputContainer}>
                    <TextInput
                      style={[styles.input, styles.titleInput, { backgroundColor: colors.card, borderColor: colors.border, color: colors.text }]}
                      placeholder="Enter task title..."
                      placeholderTextColor={colors.textSecondary}
                      value={title}
                      onChangeText={setTitle}
                    />
                    <TouchableOpacity
                      style={[styles.voiceButton, { backgroundColor: isListening ? '#ff6b6b' : colors.primary }]}
                      onPress={isListening ? stopVoiceInput : startVoiceInput}
                    >
                      <Text style={styles.voiceButtonText}>
                        {isListening ? '⏹️' : '🎤'}
                      </Text>
                    </TouchableOpacity>
                  </View>
                  {isListening && (
                    <Text style={[styles.voiceText, { color: colors.textSecondary }]}>
                      Listening: {voiceText || 'Speak now...'}
                    </Text>
                  )}

                  {/* ... rest of the modal content */}
                </ScrollView>

                <View style={[styles.modalFooter, { borderTopColor: colors.border }]}>
                  <TouchableOpacity
                    style={[styles.cancelButton, { backgroundColor: colors.border }]}
                    onPress={() => setModalVisible(false)}
                  >
                    <Text style={[styles.cancelButtonText, { color: colors.text }]}>Cancel</Text>
                  </TouchableOpacity>
                  <TouchableOpacity 
                    style={[styles.saveButton, { backgroundColor: colors.primary }]} 
                    onPress={saveTask}
                  >
                    <Text style={styles.saveButtonText}>Save</Text>
                  </TouchableOpacity>
                </View>
              </View>
            </View>
          </Modal>
        </KeyboardAvoidingView>
      </SafeAreaView>
    </GestureHandlerRootView>
  );
}

const styles = StyleSheet.create({
  // ... existing styles ...
  searchContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 15,
    borderRadius: 12,
    marginBottom: 15,
  },
  searchInput: {
    flex: 1,
    padding: 12,
    borderRadius: 8,
    fontSize: 16,
  },
  voiceButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
    marginLeft: 10,
  },
  voiceButtonText: {
    fontSize: 18,
    color: '#fff',
  },
  voiceText: {
    fontSize: 14,
    fontStyle: 'italic',
    marginTop: 5,
  },
  tabContainer: {
    flexDirection: 'row',
    borderRadius: 12,
    padding: 4,
    marginBottom: 15,
  },
  tab: {
    flex: 1,
    padding: 10,
    borderRadius: 8,
    alignItems: 'center',
  },
  tabText: {
    fontSize: 14,
    fontWeight: '600',
  },
  calendarContainer: {
    padding: 15,
  },
  calendarHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 15,
  },
  calendarTitle: {
    fontSize: 18,
    fontWeight: 'bold',
  },
  calendarNavButton: {
    fontSize: 24,
    fontWeight: 'bold',
  },
  calendarWeekdays: {
    flexDirection: 'row',
    marginBottom: 10,
  },
  weekdayText: {
    flex: 1,
    textAlign: 'center',
    fontSize: 12,
    fontWeight: '600',
  },
  calendarGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
  },
  calendarDay: {
    width: (screenWidth - 60) / 7,
    height: 40,
    alignItems: 'center',
    justifyContent: 'center',
    margin: 1,
    borderRadius: 6,
  },
  today: {
    backgroundColor: '#4CAF50',
  },
  hasTasks: {
    backgroundColor: '#2196F3',
  },
  calendarDayText: {
    fontSize: 14,
    fontWeight: '600',
  },
  taskIndicator: {
    position: 'absolute',
    bottom: 2,
    right: 2,
    backgroundColor: '#fff',
    borderRadius: 8,
    width: 16,
    height: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
  taskIndicatorText: {
    fontSize: 10,
    fontWeight: 'bold',
    color: '#333',
  },
  statsContainer: {
    flex: 1,
    padding: 20,
  },
  statsCard: {
    padding: 15,
    borderRadius: 12,
    marginBottom: 20,
    shadowColor: '#000',
    shadowOffset: {
      width: 0,
      height: 2,
    },
    shadowOpacity: 0.1,
    shadowRadius: 3.84,
    elevation: 5,
  },
  statsTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    marginBottom: 15,
    textAlign: 'center',
  },
  chart: {
    marginVertical: 8,
    borderRadius: 16,
  },
  statsSummary: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    marginTop: 15,
  },
  statItem: {
    alignItems: 'center',
  },
  statNumber: {
    fontSize: 24,
    fontWeight: 'bold',
  },
  statLabel: {
    fontSize: 12,
    marginTop: 5,
  },
  titleInputContainer: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  titleInput: {
    flex: 1,
    marginRight: 10,
  },
  // ... rest of existing styles
}); 