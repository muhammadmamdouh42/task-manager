import MaterialIcons from '@expo/vector-icons/MaterialIcons';
import AsyncStorage from '@react-native-async-storage/async-storage';
import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Animated,
  FlatList,
  Keyboard,
  LayoutAnimation,
  Platform,
  Pressable,
  StyleSheet,
  TextInput,
  TouchableOpacity,
  UIManager,
  View,
  useWindowDimensions,
  type LayoutChangeEvent,
} from 'react-native';
import { Swipeable } from 'react-native-gesture-handler';


import { ThemedText } from '@/components/ThemedText';
import { ThemedView } from '@/components/ThemedView';
import { Colors } from '@/constants/Colors';
import { useColorScheme } from '@/hooks/useColorScheme';

type Task = {
  id: string;
  description: string;
  completed: boolean;
};

export default function HomeScreen() {
  const [tasks, setTasks] = useState<Task[]>([]);
  const [draft, setDraft] = useState('');
  const colorScheme = useColorScheme();
  const palette = Colors[colorScheme ?? 'light'];
  const accentColor = colorScheme === 'dark' ? '#3b82f6' : palette.tint;
  const [showCompleted, setShowCompleted] = useState(false);
  const hasHydrated = useRef(false);
  const { height: windowHeight } = useWindowDimensions();
  const completedMaxHeight = Math.max(140, Math.floor(windowHeight * 0.4));
  const [completedRowHeight, setCompletedRowHeight] = useState<number | null>(null);
  const completedVisibleRows = 3;
  const baseRowHeightEstimate = 56;
  const completedContainerHeight = Math.min(
    completedMaxHeight,
    Math.ceil((completedRowHeight ?? baseRowHeightEstimate) * completedVisibleRows + 16)
  );

  // Undo delete toast state
  const [undoEntry, setUndoEntry] = useState<{ task: Task; index: number } | null>(null);
  const [undoVisible, setUndoVisible] = useState(false);
  const undoTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const undoOpacity = useRef(new Animated.Value(0)).current;
  const UNDO_DURATION_MS = 2500;
  const FADE_IN_MS = 150;
  const FADE_OUT_MS = 200;
  const [clearedItems, setClearedItems] = useState<{ task: Task; index: number }[] | null>(null);
  const [undoMessage, setUndoMessage] = useState<string | null>(null);

  const expandCollapseAnimation = {
    duration: 450,
    create: {
      type: LayoutAnimation.Types.easeInEaseOut,
      property: LayoutAnimation.Properties.opacity,
    },
    update: {
      type: LayoutAnimation.Types.easeInEaseOut,
    },
    delete: {
      type: LayoutAnimation.Types.easeInEaseOut,
      property: LayoutAnimation.Properties.opacity,
    },
  } as const;

  useEffect(() => {
    if (Platform.OS === 'android' && UIManager.setLayoutAnimationEnabledExperimental) {
      UIManager.setLayoutAnimationEnabledExperimental(true);
    }
  }, []);

  const remainingCount = useMemo(() => tasks.filter((t) => !t.completed).length, [tasks]);
  const completedCount = tasks.length - remainingCount;

  const { incompleteTasks, completeTasks } = useMemo(() => {
    const inc: Task[] = [];
    const comp: Task[] = [];
    for (const task of tasks) {
      if (task.completed) comp.push(task);
      else inc.push(task);
    }
    return { incompleteTasks: inc, completeTasks: comp };
  }, [tasks]);

  const inputColors = {
    bg: colorScheme === 'dark' ? '#1f2937' : '#ffffff',
    border: colorScheme === 'dark' ? '#374151' : '#e5e7eb',
    text: palette.text,
    placeholder: '#9ca3af',
  } as const;

  const cardColors = {
    bg: colorScheme === 'dark' ? '#1f2937' : '#ffffff',
    border: inputColors.border,
  } as const;

  const deleteColors = {
    bg: colorScheme === 'dark' ? 'rgba(239,68,68,0.12)' : 'rgba(239,68,68,0.06)',
    border: colorScheme === 'dark' ? 'rgba(239,68,68,0.30)' : 'rgba(239,68,68,0.18)',
    icon: colorScheme === 'dark' ? '#f87171' : '#dc2626',
  } as const;

  function addTask() {
    const trimmed = draft.trim();
    if (!trimmed) return;
    const newTask: Task = {
      id: String(Date.now()),
      description: trimmed,
      completed: false,
    };
    LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);
    setTasks((prev) => [...prev, newTask]);
    setDraft('');
    Keyboard.dismiss();
  }

  function toggleTaskCompletion(taskId: string) {
    LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);
    setTasks((prev) =>
      prev.map((task) => (task.id === taskId ? { ...task, completed: !task.completed } : task))
    );
  }

  function deleteTask(taskId: string) {
    LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);
    setTasks((prev) => {
      const index = prev.findIndex((t) => t.id === taskId);
      if (index === -1) return prev;
      const removed = prev[index];
      showUndoToast(removed, index);
      return [...prev.slice(0, index), ...prev.slice(index + 1)];
    });
  }

  function showUndo(message: string) {
    setUndoMessage(message);
    setUndoVisible(true);
    if (undoTimerRef.current) clearTimeout(undoTimerRef.current);
    undoOpacity.stopAnimation();
    undoOpacity.setValue(0);
    Animated.timing(undoOpacity, { toValue: 1, duration: FADE_IN_MS, useNativeDriver: true }).start();
    undoTimerRef.current = setTimeout(() => {
      Animated.timing(undoOpacity, { toValue: 0, duration: FADE_OUT_MS, useNativeDriver: true }).start(
        () => {
          setUndoVisible(false);
          setUndoEntry(null);
          setClearedItems(null);
          setUndoMessage(null);
        }
      );
    }, UNDO_DURATION_MS);
  }

  function showUndoToast(task: Task, index: number) {
    setUndoEntry({ task, index });
    const truncated = task.description.length > 40 ? task.description.slice(0, 40) + '…' : task.description;
    showUndo(`Deleted: ${truncated}`);
  }

  function handleUndo() {
    LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);
    if (clearedItems && clearedItems.length > 0) {
      setTasks((prev) => {
        const next = [...prev];
        const sorted = [...clearedItems].sort((a, b) => a.index - b.index);
        for (const { task, index } of sorted) {
          const clamped = Math.max(0, Math.min(index, next.length));
          next.splice(clamped, 0, task);
        }
        return next;
      });
    } else if (undoEntry) {
      const { task, index } = undoEntry;
      setTasks((prev) => {
        const clampedIndex = Math.max(0, Math.min(index, prev.length));
        return [...prev.slice(0, clampedIndex), task, ...prev.slice(clampedIndex)];
      });
    }
    if (undoTimerRef.current) clearTimeout(undoTimerRef.current);
    Animated.timing(undoOpacity, { toValue: 0, duration: FADE_OUT_MS, useNativeDriver: true }).start(() => {
      setUndoVisible(false);
      setUndoEntry(null);
      setClearedItems(null);
      setUndoMessage(null);
    });
  }

  function clearCompletedTasks() {
    LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);
    const items: { task: Task; index: number }[] = [];
    tasks.forEach((t, i) => {
      if (t.completed) items.push({ task: t, index: i });
    });
    if (items.length > 0) {
      setClearedItems(items);
      showUndo(`Cleared ${items.length} completed ${items.length === 1 ? 'task' : 'tasks'}`);
    }
    setTasks((prev) => prev.filter((task) => !task.completed));
    setShowCompleted(false);
  }

  // Load tasks once on mount
  useEffect(() => {
    (async () => {
      try {
        const raw = await AsyncStorage.getItem('TASKS');
        if (raw) {
          const parsed: Task[] = JSON.parse(raw);
          if (Array.isArray(parsed)) {
            setTasks(parsed);
          }
        }
      } catch (e) {
        // ignore hydration errors
      } finally {
        hasHydrated.current = true;
      }
    })();
  }, []);

  // Persist tasks after hydration
  useEffect(() => {
    if (!hasHydrated.current) return;
    AsyncStorage.setItem('TASKS', JSON.stringify(tasks)).catch(() => {});
  }, [tasks]);

  // Cleanup undo timer
  useEffect(() => {
    return () => {
      if (undoTimerRef.current) clearTimeout(undoTimerRef.current);
    };
  }, []);

  function renderTaskRow(item: Task, onLayout?: (e: LayoutChangeEvent) => void) {
    let swipeRef: Swipeable | null = null;

    const renderLeftActions = (progress: any) => {
      const opacity = progress?.interpolate
        ? progress.interpolate({ inputRange: [0, 0.25, 0.6, 1], outputRange: [0, 0, 0.6, 1], extrapolate: 'clamp' })
        : 1;
      return (
        <Animated.View style={[styles.swipeAction, styles.swipeLeft, { backgroundColor: accentColor, opacity }]}>
          <MaterialIcons name={item.completed ? 'undo' : 'check'} size={18} color="#ffffff" />
          <ThemedText style={[styles.swipeActionText, { color: '#ffffff' }]}>
            {item.completed ? 'Uncomplete' : 'Complete'}
          </ThemedText>
        </Animated.View>
      );
    };

    const renderRightActions = (progress: any) => {
      const opacity = progress?.interpolate
        ? progress.interpolate({ inputRange: [0, 0.25, 0.6, 1], outputRange: [0, 0, 0.6, 1], extrapolate: 'clamp' })
        : 1;
      return (
        <Animated.View style={[styles.swipeAction, styles.swipeRight, { backgroundColor: deleteColors.bg, borderColor: deleteColors.border, opacity }]}>
          <MaterialIcons name="delete" size={18} color={deleteColors.icon} />
          <ThemedText style={[styles.swipeActionText, { color: deleteColors.icon }]}>Delete</ThemedText>
        </Animated.View>
      );
    };

    return (
      <View
        style={[
          styles.rowContainer,
          { backgroundColor: cardColors.bg, borderColor: cardColors.border },
        ]}
      >
        <Swipeable
          ref={(r) => {
            swipeRef = r;
          }}
          renderLeftActions={renderLeftActions}
          renderRightActions={renderRightActions}
          leftThreshold={56}
          rightThreshold={56}
          friction={2}
          overshootLeft={false}
          overshootRight={false}
          onSwipeableLeftOpen={() => {
            toggleTaskCompletion(item.id);
            swipeRef?.close();
          }}
          onSwipeableRightOpen={() => {
            deleteTask(item.id);
            swipeRef?.close();
          }}
        >
          <TouchableOpacity
            accessibilityRole="button"
            accessibilityLabel={item.completed ? 'Mark as incomplete' : 'Mark as complete'}
            onPress={() => toggleTaskCompletion(item.id)}
            activeOpacity={0.7}
            style={styles.taskRow}
            onLayout={onLayout}
          >
            <View style={styles.iconButton}>
              <MaterialIcons
                name={item.completed ? 'check-box' : 'check-box-outline-blank'}
                size={24}
                color={item.completed ? '#16a34a' : '#9ca3af'}
              />
            </View>

            <View style={styles.taskTextContainer}>
              <ThemedText style={[styles.taskText, item.completed && styles.completedText]}>
                {item.description}
              </ThemedText>
            </View>

            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Delete task"
              onPress={() => deleteTask(item.id)}
              android_ripple={{ color: 'rgba(239,68,68,0.15)' }}
              style={({ pressed }) => [
                styles.deleteBubble,
                { backgroundColor: deleteColors.bg, borderColor: deleteColors.border },
                pressed && { transform: [{ scale: 0.97 }] },
              ]}
              hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
            >
              <MaterialIcons name="delete" size={18} color={deleteColors.icon} />
            </Pressable>
          </TouchableOpacity>
        </Swipeable>
      </View>
    );
  }

  function renderItem({ item }: { item: Task }) {
    return renderTaskRow(item);
  }

  return (
    <ThemedView style={styles.container}>
      <ThemedText type="title" style={styles.title}>Task Manager</ThemedText>

      <View style={styles.inputRow}>
        <TextInput
          placeholder="Add a new task..."
          placeholderTextColor={inputColors.placeholder}
          value={draft}
          onChangeText={setDraft}
          onSubmitEditing={addTask}
          returnKeyType="done"
          style={[styles.input, { backgroundColor: inputColors.bg, borderColor: inputColors.border, color: inputColors.text }]}
        />
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Add task"
          onPress={addTask}
          android_ripple={{ color: 'rgba(255,255,255,0.25)' }}
          style={({ pressed }) => [
            styles.addButton,
            { backgroundColor: accentColor },
            pressed && { opacity: 0.9, transform: [{ scale: 0.98 }] },
          ]}
        >
          <MaterialIcons name="add" size={24} color="#ffffff" />
        </Pressable>
      </View>

      <View style={styles.counterRow}>
        <ThemedText style={[styles.counterText, { color: palette.icon }]}>
          {remainingCount} {remainingCount === 1 ? 'task' : 'tasks'} remaining
        </ThemedText>
      </View>

      <FlatList
        data={incompleteTasks}
        keyExtractor={(item) => item.id}
        renderItem={renderItem}
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={incompleteTasks.length === 0 ? styles.emptyListContainer : undefined}
        ListEmptyComponent={() => (
          <ThemedText style={[styles.emptyText, { color: palette.icon }]}>
            {tasks.length === 0
              ? 'No tasks yet. Add your first task above.'
              : 'All tasks completed. Add a new task above.'}
          </ThemedText>
        )}
      />

      {completedCount > 0 && (
        <View>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={showCompleted ? 'Collapse completed tasks' : 'Expand completed tasks'}
            onPress={() => {
              LayoutAnimation.configureNext(expandCollapseAnimation as any);
              setShowCompleted((v) => !v);
            }}
            android_ripple={{ color: 'rgba(0,0,0,0.06)' }}
            style={styles.completedToggleRow}
          >
            <ThemedText style={[styles.completedHeader, { color: palette.icon }] }>
              Completed ({completedCount})
            </ThemedText>
            <View style={styles.completedActionsRow}>
              {showCompleted && (
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel="Clear completed tasks"
                  onPress={clearCompletedTasks}
                  android_ripple={{ color: 'rgba(0,0,0,0.05)' }}
                  style={({ pressed }) => [
                    styles.clearCompletedButton,
                    { borderColor: accentColor },
                    pressed && {
                      backgroundColor:
                        colorScheme === 'dark' ? 'rgba(59,130,246,0.12)' : 'rgba(59,130,246,0.08)',
                    },
                  ]}
                >
                  <ThemedText type="defaultSemiBold" style={[styles.clearCompletedText, { color: accentColor }]}>Clear</ThemedText>
                </Pressable>
              )}
              <MaterialIcons
                name={showCompleted ? 'expand-less' : 'expand-more'}
                size={20}
                color={palette.icon}
              />
            </View>
          </Pressable>
          {showCompleted && (
            <View style={[styles.completedContainer, { height: completedContainerHeight }]}>
              <FlatList
                data={completeTasks}
                keyExtractor={(item) => item.id}
                renderItem={({ item, index }) =>
                  renderTaskRow(
                    item,
                    index === 0 && completedRowHeight == null
                      ? (e) => {
                          LayoutAnimation.configureNext(expandCollapseAnimation as any);
                          setCompletedRowHeight(e.nativeEvent.layout.height);
                        }
                      : undefined
                  )
                }
                keyboardShouldPersistTaps="handled"
                nestedScrollEnabled
              />
            </View>
          )}
        </View>
      )}
      {undoVisible && (
        <Animated.View
          accessibilityRole="alert"
          style={[
            styles.undoToast,
            { backgroundColor: cardColors.bg, borderColor: cardColors.border },
            { opacity: undoOpacity },
          ]}
        >
          <ThemedText style={styles.undoText}>
            {undoMessage ?? (undoEntry?.task
              ? `Deleted: ${undoEntry.task.description.length > 40 ? undoEntry.task.description.slice(0, 40) + '…' : undoEntry.task.description}`
              : 'Task deleted')}
          </ThemedText>
          <TouchableOpacity
            accessibilityRole="button"
            accessibilityLabel="Undo action"
            onPress={handleUndo}
            style={styles.undoButton}
            activeOpacity={0.7}
          >
            <ThemedText type="defaultSemiBold" style={[styles.undoButtonText, { color: accentColor }]}>Undo</ThemedText>
          </TouchableOpacity>
        </Animated.View>
      )}
    </ThemedView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    padding: 16,
    gap: 12,
    position: 'relative',
  },
  title: {
    marginTop: 4,
    alignSelf: 'center',
    textAlign: 'center',
    marginBottom: 12,
  },
  inputRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  input: {
    flex: 1,
    height: 44,
    paddingHorizontal: 12,
    borderWidth: 1,
    borderRadius: 8,
    ...(Platform.OS === 'web'
      ? ({ outlineStyle: 'none', outlineWidth: 0 } as any)
      : {}),
  },
  addButton: {
    height: 44,
    width: 44,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
  },
  counterRow: {
    marginTop: 4,
    marginBottom: 4,
  },
  counterText: {
    fontSize: 14,
  },
  taskRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 10,
    paddingHorizontal: 8,
  },
  iconButton: {
    height: 36,
    width: 36,
    alignItems: 'center',
    justifyContent: 'center',
  },
  deleteBubble: {
    height: 36,
    width: 36,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
  },
  taskTextContainer: {
    flex: 1,
    marginHorizontal: 8,
  },
  taskText: {
    fontSize: 16,
  },
  completedText: {
    textDecorationLine: 'line-through',
    color: '#9ca3af',
  },
  emptyListContainer: {
    flexGrow: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  emptyText: {
    fontSize: 14,
  },
  completedHeader: {
    fontSize: 12,
    marginTop: 8,
    marginBottom: 4,
  },
  completedToggleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 2,
  },
  swipeAction: {
    width: 120,
    height: '100%',
    borderRadius: 8,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 12,
    gap: 6,
  },
  swipeLeft: {},
  swipeRight: {},
  swipeActionText: {
    fontSize: 14,
  },
  completedActionsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  clearCompletedButton: {
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 6,
    borderWidth: 1,
  },
  clearCompletedText: {
    fontSize: 12,
  },
  completedContainer: {
    borderTopWidth: 0,
    marginTop: 8,
  },
  undoToast: {
    position: 'absolute',
    left: 16,
    right: 16,
    bottom: 16,
    borderWidth: 1,
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 10,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    shadowColor: '#000',
    shadowOpacity: 0.15,
    shadowRadius: 6,
    shadowOffset: { width: 0, height: 2 },
    elevation: 2,
    zIndex: 50,
  },
  undoText: {
    fontSize: 14,
  },
  undoButton: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 6,
  },
  undoButtonText: {
    fontSize: 14,
  },
  rowContainer: {
    borderRadius: 8,
    borderWidth: 1,
    marginBottom: 8,
    overflow: 'hidden',
  },
});


