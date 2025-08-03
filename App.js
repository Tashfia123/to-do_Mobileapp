import React, { useState, useEffect } from 'react';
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
  Dimensions,
} from 'react-native';
import { StatusBar } from 'expo-status-bar';
import * as Notifications from 'expo-notifications';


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

export default function App() {
  const [tasks, setTasks] = useState([]);
  const [modalVisible, setModalVisible] = useState(false);
  const [editingTask, setEditingTask] = useState(null);
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [category, setCategory] = useState('personal');
  const [priority, setPriority] = useState('medium');
  const [tags, setTags] = useState('');
  const [dueDate, setDueDate] = useState('');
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
  
  // Calendar integration
  const [currentView, setCurrentView] = useState('list'); // 'list', 'calendar'
  const [selectedDate, setSelectedDate] = useState(new Date());
  const [calendarTasks, setCalendarTasks] = useState({});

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

  const requestNotificationPermissions = async () => {
    const { status } = await Notifications.requestPermissionsAsync();
    if (status !== 'granted') {
      Alert.alert('Permission needed', 'Please enable notifications to receive reminders.');
    }
  };

  const scheduleNotification = async (task) => {
    if (!enableReminder || !dueDate) return;

    const [year, month, day] = dueDate.split('-').map(Number);
    const dueDateTime = new Date(year, month - 1, day, 9, 0); // Default to 9 AM
    const reminderDateTime = new Date(dueDateTime.getTime() - (parseInt(reminderTime) * 60 * 1000));

    if (reminderDateTime > new Date()) {
      await Notifications.scheduleNotificationAsync({
        content: {
          title: 'Task Reminder',
          body: `"${task.title}" is due in ${reminderTime} minutes!`,
          data: { taskId: task.id },
        },
        trigger: {
          date: reminderDateTime,
        },
      });
    }
  };

  const resetForm = () => {
    setTitle('');
    setDescription('');
    setCategory('personal');
    setPriority('medium');
    setTags('');
    setDueDate('');
    setEnableReminder(false);
    setReminderTime('15');
    setRecurring('none');
    setSubtasks([]);
    setNewSubtask('');
    setEditingTask(null);
  };

  const openModal = (task = null) => {
    if (task) {
      setEditingTask(task);
      setTitle(task.title);
      setDescription(task.description || '');
      setCategory(task.category || 'personal');
      setPriority(task.priority || 'medium');
      setTags(task.tags || '');
      setDueDate(task.dueDate || '');
      setEnableReminder(task.enableReminder || false);
      setReminderTime(task.reminderTime || '15');
      setRecurring(task.recurring || 'none');
      setSubtasks(task.subtasks || []);
    } else {
      resetForm();
    }
    setModalVisible(true);
  };

  const addSubtask = () => {
    if (newSubtask.trim()) {
      setSubtasks([...subtasks, { id: Date.now().toString(), text: newSubtask.trim(), completed: false }]);
      setNewSubtask('');
    }
  };

  const toggleSubtask = (subtaskId) => {
    setSubtasks(subtasks.map(subtask =>
      subtask.id === subtaskId ? { ...subtask, completed: !subtask.completed } : subtask
    ));
  };

  const deleteSubtask = (subtaskId) => {
    setSubtasks(subtasks.filter(subtask => subtask.id !== subtaskId));
  };

  const saveTask = () => {
    if (!title.trim()) {
      Alert.alert('Error', 'Please enter a task title!');
      return;
    }

    const taskData = {
      title: title.trim(),
      description: description.trim(),
      category,
      priority,
      tags: tags.trim(),
      dueDate,
      enableReminder,
      reminderTime,
      recurring,
      subtasks,
      completed: false,
    };

    if (editingTask) {
      setTasks(tasks.map(task => 
        task.id === editingTask.id 
          ? { ...task, ...taskData }
          : task
      ));
      if (enableReminder) {
        scheduleNotification({ ...editingTask, ...taskData });
      }
    } else {
      const newTask = {
        ...taskData,
        id: Date.now().toString(),
        createdAt: new Date().toISOString(),
      };
      setTasks([...tasks, newTask]);
      if (enableReminder) {
        scheduleNotification(newTask);
      }
    }

    setModalVisible(false);
    resetForm();
  };

  const toggleTask = (id) => {
    setTasks(tasks.map(task =>
      task.id === id ? { ...task, completed: !task.completed } : task
    ));
  };

  const deleteTask = (id) => {
    Alert.alert(
      'Delete Task',
      'Are you sure you want to delete this task?',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: () => setTasks(tasks.filter(task => task.id !== id)),
        },
      ]
    );
  };

  const formatDate = (date) => {
    if (!date) return '';
    const [year, month, day] = date.split('-');
    return `${month}/${day}/${year}`;
  };

  const isOverdue = (task) => {
    if (!task.dueDate || task.completed) return false;
    const [year, month, day] = task.dueDate.split('-').map(Number);
    const dueDateTime = new Date(year, month - 1, day, 23, 59); // End of day
    return dueDateTime < new Date();
  };

  const getFilteredTasks = () => {
    let filtered = tasks;
    
    if (filterCategory !== 'all') {
      filtered = filtered.filter(task => task.category === filterCategory);
    }
    
    if (filterPriority !== 'all') {
      filtered = filtered.filter(task => task.priority === filterPriority);
    }
    
    return filtered;
  };

  const getPriorityColor = (priority) => {
    const priorityObj = PRIORITIES.find(p => p.value === priority);
    return priorityObj ? priorityObj.color : colors.textSecondary;
  };

  const getCategoryColor = (category) => {
    const categoryObj = CATEGORIES.find(c => c.value === category);
    return categoryObj ? categoryObj.color : colors.textSecondary;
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

  const renderSubtask = (subtask) => (
    <View key={subtask.id} style={[styles.subtaskContainer, { backgroundColor: colors.surface }]}>
      <TouchableOpacity
        style={styles.subtaskContent}
        onPress={() => toggleSubtask(subtask.id)}
      >
        <View style={[styles.subtaskCheckbox, subtask.completed && { backgroundColor: colors.primary }]}>
          {subtask.completed && <Text style={styles.checkmark}>✓</Text>}
        </View>
        <Text style={[styles.subtaskText, { color: colors.textSecondary }, subtask.completed && styles.completedTaskText]}>
          {subtask.text}
        </Text>
      </TouchableOpacity>
      <TouchableOpacity
        style={[styles.deleteSubtaskButton, { backgroundColor: '#ff6b6b' }]}
        onPress={() => deleteSubtask(subtask.id)}
      >
        <Text style={styles.deleteSubtaskText}>×</Text>
      </TouchableOpacity>
    </View>
  );

  const renderTask = ({ item, index }) => {
    const completedSubtasks = item.subtasks?.filter(subtask => subtask.completed).length || 0;
    const totalSubtasks = item.subtasks?.length || 0;
    
    return (
      <Animated.View
        style={[
          styles.taskContainer,
          {
            backgroundColor: colors.card,
            borderColor: colors.border,
            shadowColor: colors.shadow,
          },
          isOverdue(item) && { borderLeftColor: '#ff6b6b', borderLeftWidth: 4 },
        ]}
      >
          <TouchableOpacity
            style={styles.taskContent}
            onPress={() => toggleTask(item.id)}
          >
            <View style={styles.taskHeader}>
              <View style={[styles.checkbox, item.completed && { backgroundColor: colors.primary }]}>
                {item.completed && <Text style={styles.checkmark}>✓</Text>}
              </View>
              <View style={styles.taskInfo}>
                <Text style={[styles.taskTitle, { color: colors.text }, item.completed && styles.completedTaskText]}>
                  {item.title}
                </Text>
                {item.description && (
                  <Text style={[styles.taskDescription, { color: colors.textSecondary }, item.completed && styles.completedTaskText]}>
                    {item.description}
                  </Text>
                )}
              </View>
            </View>

            <View style={styles.taskMeta}>
              <View style={styles.taskTags}>
                <View style={[styles.categoryTag, { backgroundColor: getCategoryColor(item.category) }]}>
                  <Text style={styles.categoryText}>
                    {CATEGORIES.find(c => c.value === item.category)?.label}
                  </Text>
                </View>
                <View style={[styles.priorityTag, { backgroundColor: getPriorityColor(item.priority) }]}>
                  <Text style={styles.priorityText}>
                    {PRIORITIES.find(p => p.value === item.priority)?.label}
                  </Text>
                </View>
                {item.tags && (
                  <View style={styles.tagsContainer}>
                    {item.tags.split(',').map((tag, index) => (
                      <View key={index} style={[styles.tag, { backgroundColor: colors.border }]}>
                        <Text style={[styles.tagText, { color: colors.textSecondary }]}>#{tag.trim()}</Text>
                      </View>
                    ))}
                  </View>
                )}
              </View>

              {item.dueDate && (
                <Text style={[styles.dueDate, { color: colors.textSecondary }, isOverdue(item) && styles.overdueText]}>
                  {isOverdue(item) ? '⚠️ ' : '📅 '}
                  {formatDate(item.dueDate)}
                </Text>
              )}

              {totalSubtasks > 0 && (
                <View style={styles.subtasksProgressContainer}>
                  <Text style={[styles.subtasksProgress, { color: colors.textSecondary }]}>
                    📋 {completedSubtasks}/{totalSubtasks} subtasks
                  </Text>
                  <View style={[styles.progressBar, { backgroundColor: colors.border }]}>
                    <Animated.View
                      style={[
                        styles.progressFill,
                        {
                          backgroundColor: colors.primary,
                          width: `${(completedSubtasks / totalSubtasks) * 100}%`,
                        },
                      ]}
                    />
                  </View>
                </View>
              )}

              {item.recurring !== 'none' && (
                <Text style={[styles.recurringText, { color: colors.textSecondary }]}>
                  🔄 {RECURRING_OPTIONS.find(r => r.value === item.recurring)?.label}
                </Text>
              )}
            </View>

            {item.subtasks && item.subtasks.length > 0 && (
              <View style={[styles.subtasksContainer, { borderTopColor: colors.border }]}>
                {item.subtasks.slice(0, 3).map(renderSubtask)}
                {item.subtasks.length > 3 && (
                  <Text style={[styles.moreSubtasksText, { color: colors.textSecondary }]}>
                    +{item.subtasks.length - 3} more subtasks
                  </Text>
                )}
              </View>
            )}
          </TouchableOpacity>

          <View style={styles.taskActions}>
            <TouchableOpacity
              style={[styles.editButton, { backgroundColor: '#ffa726' }]}
              onPress={() => openModal(item)}
            >
              <Text style={styles.editButtonText}>✏️</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[styles.deleteButton, { backgroundColor: '#ff6b6b' }]}
              onPress={() => deleteTask(item.id)}
            >
              <Text style={styles.deleteButtonText}>×</Text>
            </TouchableOpacity>
          </View>
        </Animated.View>
      );
  };

  const filteredTasks = getFilteredTasks();
  const pendingTasks = filteredTasks.filter(task => !task.completed);
  const completedTasks = filteredTasks.filter(task => task.completed);
  const overdueTasks = filteredTasks.filter(task => isOverdue(task));
  const totalProgress = tasks.length > 0 ? completedTasks.length / tasks.length : 0;

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: colors.background }]}>
        <StatusBar style={darkMode ? 'light' : 'dark'} />
        <KeyboardAvoidingView
          behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
          style={styles.container}
        >
          <View style={[styles.header, { backgroundColor: colors.surface, borderBottomColor: colors.border }]}>
            <View style={styles.headerTop}>
              <Text style={[styles.title, { color: colors.text }]}>My Todo List</Text>
              <TouchableOpacity
                style={[styles.themeToggle, { backgroundColor: colors.border }]}
                onPress={() => setDarkMode(!darkMode)}
              >
                <Text style={[styles.themeToggleText, { color: colors.text }]}>
                  {darkMode ? '☀️' : '🌙'}
                </Text>
              </TouchableOpacity>
            </View>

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
            </View>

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
                      width: `${totalProgress * 100}%`,
                    },
                  ]}
                />
              </View>
            </View>

            {currentView === 'list' && (
              <>
                {overdueTasks.length > 0 && (
                  <View style={styles.overdueContainer}>
                    <Text style={styles.overdueCount}>
                      ⚠️ {overdueTasks.length} overdue tasks
                    </Text>
                  </View>
                )}
                
                <TouchableOpacity
                  style={[styles.filterButton, { backgroundColor: colors.border }]}
                  onPress={() => setShowFilters(!showFilters)}
                >
                  <Text style={[styles.filterButtonText, { color: colors.text }]}>
                    {showFilters ? 'Hide Filters' : 'Show Filters'}
                  </Text>
                </TouchableOpacity>

                {showFilters && (
                  <View style={[styles.filtersContainer, { backgroundColor: colors.card }]}>
                    <View style={styles.filterRow}>
                      <Text style={[styles.filterLabel, { color: colors.text }]}>Category:</Text>
                      <TouchableOpacity
                        style={[styles.customPicker, { backgroundColor: colors.card, borderColor: colors.border }]}
                        onPress={() => {
                          Alert.alert(
                            'Select Category',
                            '',
                            [
                              { text: 'All Categories', onPress: () => setFilterCategory('all') },
                              ...CATEGORIES.map(cat => ({
                                text: cat.label,
                                onPress: () => setFilterCategory(cat.value)
                              }))
                            ]
                          );
                        }}
                      >
                        <Text style={[styles.pickerText, { color: colors.text }]}>
                          {filterCategory === 'all' ? 'All Categories' : CATEGORIES.find(c => c.value === filterCategory)?.label}
                        </Text>
                      </TouchableOpacity>
                    </View>
                    <View style={styles.filterRow}>
                      <Text style={[styles.filterLabel, { color: colors.text }]}>Priority:</Text>
                      <TouchableOpacity
                        style={[styles.customPicker, { backgroundColor: colors.card, borderColor: colors.border }]}
                        onPress={() => {
                          Alert.alert(
                            'Select Priority',
                            '',
                            [
                              { text: 'All Priorities', onPress: () => setFilterPriority('all') },
                              ...PRIORITIES.map(pri => ({
                                text: pri.label,
                                onPress: () => setFilterPriority(pri.value)
                              }))
                            ]
                          );
                        }}
                      >
                        <Text style={[styles.pickerText, { color: colors.text }]}>
                          {filterPriority === 'all' ? 'All Priorities' : PRIORITIES.find(p => p.value === filterPriority)?.label}
                        </Text>
                      </TouchableOpacity>
                    </View>
                  </View>
                )}
              </>
            )}

            {currentView === 'calendar' && renderCalendarView()}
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

          {/* Task Modal */}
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
                  <TextInput
                    style={[styles.input, { backgroundColor: colors.card, borderColor: colors.border, color: colors.text }]}
                    placeholder="Enter task title..."
                    placeholderTextColor={colors.textSecondary}
                    value={title}
                    onChangeText={setTitle}
                  />

                  <Text style={[styles.inputLabel, { color: colors.text }]}>Description</Text>
                  <TextInput
                    style={[styles.input, styles.textArea, { backgroundColor: colors.card, borderColor: colors.border, color: colors.text }]}
                    placeholder="Enter task description..."
                    placeholderTextColor={colors.textSecondary}
                    value={description}
                    onChangeText={setDescription}
                    multiline
                    numberOfLines={3}
                  />

                  <View style={styles.rowContainer}>
                    <View style={styles.halfWidth}>
                      <Text style={[styles.inputLabel, { color: colors.text }]}>Category</Text>
                      <TouchableOpacity
                        style={[styles.customPicker, { backgroundColor: colors.card, borderColor: colors.border }]}
                        onPress={() => {
                          Alert.alert(
                            'Select Category',
                            '',
                            CATEGORIES.map(cat => ({
                              text: cat.label,
                              onPress: () => setCategory(cat.value)
                            }))
                          );
                        }}
                      >
                        <Text style={[styles.pickerText, { color: colors.text }]}>
                          {CATEGORIES.find(c => c.value === category)?.label}
                        </Text>
                      </TouchableOpacity>
                    </View>
                    <View style={styles.halfWidth}>
                      <Text style={[styles.inputLabel, { color: colors.text }]}>Priority</Text>
                      <TouchableOpacity
                        style={[styles.customPicker, { backgroundColor: colors.card, borderColor: colors.border }]}
                        onPress={() => {
                          Alert.alert(
                            'Select Priority',
                            '',
                            PRIORITIES.map(pri => ({
                              text: pri.label,
                              onPress: () => setPriority(pri.value)
                            }))
                          );
                        }}
                      >
                        <Text style={[styles.pickerText, { color: colors.text }]}>
                          {PRIORITIES.find(p => p.value === priority)?.label}
                        </Text>
                      </TouchableOpacity>
                    </View>
                  </View>

                  <Text style={[styles.inputLabel, { color: colors.text }]}>Tags (comma separated)</Text>
                  <TextInput
                    style={[styles.input, { backgroundColor: colors.card, borderColor: colors.border, color: colors.text }]}
                    placeholder="work, urgent, project"
                    placeholderTextColor={colors.textSecondary}
                    value={tags}
                    onChangeText={setTags}
                  />

                  <Text style={[styles.inputLabel, { color: colors.text }]}>Due Date</Text>
                  <TextInput
                    style={[styles.input, { backgroundColor: colors.card, borderColor: colors.border, color: colors.text }]}
                    placeholder="YYYY-MM-DD"
                    placeholderTextColor={colors.textSecondary}
                    value={dueDate}
                    onChangeText={setDueDate}
                  />

                  <Text style={[styles.inputLabel, { color: colors.text }]}>Recurring</Text>
                  <TouchableOpacity
                    style={[styles.customPicker, { backgroundColor: colors.card, borderColor: colors.border }]}
                    onPress={() => {
                      Alert.alert(
                        'Select Recurring',
                        '',
                        RECURRING_OPTIONS.map(option => ({
                          text: option.label,
                          onPress: () => setRecurring(option.value)
                        }))
                      );
                    }}
                  >
                    <Text style={[styles.pickerText, { color: colors.text }]}>
                      {RECURRING_OPTIONS.find(r => r.value === recurring)?.label}
                    </Text>
                  </TouchableOpacity>

                  <View style={styles.reminderContainer}>
                    <Text style={[styles.inputLabel, { color: colors.text }]}>Enable Reminder</Text>
                    <Switch
                      value={enableReminder}
                      onValueChange={setEnableReminder}
                      trackColor={{ false: colors.border, true: colors.primary }}
                      thumbColor={enableReminder ? '#fff' : '#f4f3f4'}
                    />
                  </View>

                  {enableReminder && (
                    <TextInput
                      style={[styles.input, { backgroundColor: colors.card, borderColor: colors.border, color: colors.text }]}
                      placeholder="Remind me X minutes before due"
                      placeholderTextColor={colors.textSecondary}
                      value={reminderTime}
                      onChangeText={setReminderTime}
                      keyboardType="numeric"
                    />
                  )}

                  <Text style={[styles.inputLabel, { color: colors.text }]}>Subtasks</Text>
                  <View style={styles.subtaskInputContainer}>
                    <TextInput
                      style={[styles.input, styles.subtaskInput, { backgroundColor: colors.card, borderColor: colors.border, color: colors.text }]}
                      placeholder="Add a subtask..."
                      placeholderTextColor={colors.textSecondary}
                      value={newSubtask}
                      onChangeText={setNewSubtask}
                      onSubmitEditing={addSubtask}
                    />
                    <TouchableOpacity 
                      style={[styles.addSubtaskButton, { backgroundColor: colors.primary }]} 
                      onPress={addSubtask}
                    >
                      <Text style={styles.addSubtaskButtonText}>+</Text>
                    </TouchableOpacity>
                  </View>

                  {subtasks.map(renderSubtask)}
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
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  header: {
    padding: 20,
    paddingTop: 40,
    borderBottomWidth: 1,
  },
  headerTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 15,
  },
  title: {
    fontSize: 28,
    fontWeight: 'bold',
  },
  themeToggle: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
  },
  themeToggleText: {
    fontSize: 18,
  },
  progressContainer: {
    marginBottom: 15,
  },
  progressInfo: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  progressText: {
    fontSize: 16,
    fontWeight: '600',
  },
  statsText: {
    fontSize: 14,
  },
  progressBar: {
    height: 8,
    borderRadius: 4,
    overflow: 'hidden',
  },
  progressFill: {
    height: '100%',
    borderRadius: 4,
  },
  overdueContainer: {
    backgroundColor: '#fff3cd',
    padding: 10,
    borderRadius: 8,
    marginBottom: 10,
  },
  overdueCount: {
    fontSize: 14,
    color: '#856404',
    fontWeight: '600',
    textAlign: 'center',
  },
  filterButton: {
    padding: 12,
    borderRadius: 8,
    alignItems: 'center',
    marginBottom: 10,
  },
  filterButtonText: {
    fontSize: 14,
    fontWeight: '600',
  },
  filtersContainer: {
    padding: 15,
    borderRadius: 8,
    marginTop: 10,
  },
  filterRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 10,
  },
  filterLabel: {
    fontSize: 14,
    fontWeight: '600',
    width: 80,
  },
  customPicker: {
    flex: 1,
    height: 50,
    borderWidth: 1,
    borderRadius: 8,
    padding: 12,
    justifyContent: 'center',
  },
  pickerText: {
    fontSize: 16,
  },
  list: {
    flex: 1,
    paddingHorizontal: 20,
  },
  taskContainer: {
    backgroundColor: '#fff',
    marginVertical: 5,
    padding: 15,
    borderRadius: 12,
    borderWidth: 1,
    shadowColor: '#000',
    shadowOffset: {
      width: 0,
      height: 2,
    },
    shadowOpacity: 0.1,
    shadowRadius: 3.84,
    elevation: 5,
  },
  taskContent: {
    flex: 1,
  },
  taskHeader: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    marginBottom: 10,
  },
  checkbox: {
    width: 24,
    height: 24,
    borderRadius: 12,
    borderWidth: 2,
    borderColor: '#ddd',
    marginRight: 15,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 2,
  },
  checkmark: {
    color: '#fff',
    fontSize: 16,
    fontWeight: 'bold',
  },
  taskInfo: {
    flex: 1,
  },
  taskTitle: {
    fontSize: 16,
    fontWeight: '600',
    marginBottom: 2,
  },
  taskDescription: {
    fontSize: 14,
    marginBottom: 4,
  },
  taskMeta: {
    marginBottom: 10,
  },
  taskTags: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    marginBottom: 8,
  },
  categoryTag: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 12,
    marginRight: 8,
    marginBottom: 4,
  },
  categoryText: {
    color: '#fff',
    fontSize: 12,
    fontWeight: '600',
  },
  priorityTag: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 12,
    marginRight: 8,
    marginBottom: 4,
  },
  priorityText: {
    color: '#fff',
    fontSize: 12,
    fontWeight: '600',
  },
  tagsContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
  },
  tag: {
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 8,
    marginRight: 4,
    marginBottom: 4,
  },
  tagText: {
    fontSize: 11,
  },
  dueDate: {
    fontSize: 12,
    marginBottom: 4,
  },
  overdueText: {
    color: '#ff6b6b',
    fontWeight: 'bold',
  },
  subtasksProgressContainer: {
    marginBottom: 4,
  },
  subtasksProgress: {
    fontSize: 12,
    marginBottom: 4,
  },
  recurringText: {
    fontSize: 12,
  },
  subtasksContainer: {
    marginTop: 10,
    paddingTop: 10,
    borderTopWidth: 1,
  },
  subtaskContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 5,
    padding: 8,
    borderRadius: 6,
  },
  subtaskContent: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
  },
  subtaskCheckbox: {
    width: 16,
    height: 16,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#ddd',
    marginRight: 8,
    alignItems: 'center',
    justifyContent: 'center',
  },
  subtaskText: {
    fontSize: 13,
    flex: 1,
  },
  deleteSubtaskButton: {
    width: 20,
    height: 20,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  deleteSubtaskText: {
    color: '#fff',
    fontSize: 12,
    fontWeight: 'bold',
  },
  moreSubtasksText: {
    fontSize: 12,
    fontStyle: 'italic',
  },
  completedTaskText: {
    textDecorationLine: 'line-through',
    color: '#888',
  },
  taskActions: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'flex-end',
    marginTop: 10,
  },
  editButton: {
    width: 30,
    height: 30,
    borderRadius: 15,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 8,
  },
  editButtonText: {
    fontSize: 14,
  },
  deleteButton: {
    width: 30,
    height: 30,
    borderRadius: 15,
    alignItems: 'center',
    justifyContent: 'center',
  },
  deleteButtonText: {
    color: '#fff',
    fontSize: 18,
    fontWeight: 'bold',
  },
  fab: {
    position: 'absolute',
    bottom: 30,
    right: 30,
    width: 60,
    height: 60,
    borderRadius: 30,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#000',
    shadowOffset: {
      width: 0,
      height: 4,
    },
    shadowOpacity: 0.3,
    shadowRadius: 4.65,
    elevation: 8,
  },
  fabText: {
    color: '#fff',
    fontSize: 30,
    fontWeight: 'bold',
  },
  modalOverlay: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  modalContent: {
    borderRadius: 20,
    width: '90%',
    maxHeight: '80%',
    shadowColor: '#000',
    shadowOffset: {
      width: 0,
      height: 10,
    },
    shadowOpacity: 0.25,
    shadowRadius: 10,
    elevation: 10,
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 20,
    borderBottomWidth: 1,
  },
  modalTitle: {
    fontSize: 20,
    fontWeight: 'bold',
  },
  closeButton: {
    width: 30,
    height: 30,
    borderRadius: 15,
    alignItems: 'center',
    justifyContent: 'center',
  },
  closeButtonText: {
    fontSize: 20,
  },
  modalBody: {
    padding: 20,
  },
  inputLabel: {
    fontSize: 16,
    fontWeight: '600',
    marginBottom: 8,
    marginTop: 15,
  },
  input: {
    borderWidth: 1,
    borderRadius: 8,
    padding: 12,
    fontSize: 16,
  },
  textArea: {
    height: 80,
    textAlignVertical: 'top',
  },
  rowContainer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  halfWidth: {
    width: '48%',
  },

  reminderContainer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 15,
  },
  subtaskInputContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 10,
  },
  subtaskInput: {
    flex: 1,
    marginRight: 10,
  },
  addSubtaskButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
  },
  addSubtaskButtonText: {
    color: '#fff',
    fontSize: 20,
    fontWeight: 'bold',
  },
  modalFooter: {
    flexDirection: 'row',
    padding: 20,
    borderTopWidth: 1,
  },
  cancelButton: {
    flex: 1,
    padding: 15,
    borderRadius: 8,
    marginRight: 10,
    alignItems: 'center',
  },
  cancelButtonText: {
    fontSize: 16,
    fontWeight: '600',
  },
  saveButton: {
    flex: 1,
    padding: 15,
    borderRadius: 8,
    marginLeft: 10,
    alignItems: 'center',
  },
  saveButtonText: {
    fontSize: 16,
    color: '#fff',
    fontWeight: '600',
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
    width: (Dimensions.get('window').width - 60) / 7,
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
});

