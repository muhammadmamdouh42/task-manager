import MaterialIcons from '@expo/vector-icons/MaterialIcons';
import React from 'react';
import { Animated, Pressable, StyleSheet, TouchableOpacity, View } from 'react-native';
import { Swipeable } from 'react-native-gesture-handler';
import type { Task } from '@/types/task';
import { ThemedText } from '@/components/ThemedText';

type Props = {
  task: Task;
  onToggle: (taskId: string) => void;
  onDelete: (taskId: string) => void;
  cardColors: { bg: string; border: string };
  deleteColors: { bg: string; border: string; icon: string };
  accentColor: string;
  onLayout?: (e: any) => void;
};

export function TaskRow({ task, onToggle, onDelete, cardColors, deleteColors, accentColor, onLayout }: Props) {
  let swipeRef: Swipeable | null = null;

  const renderLeftActions = (progress: any) => {
    const opacity = progress?.interpolate
      ? progress.interpolate({ inputRange: [0, 0.25, 0.6, 1], outputRange: [0, 0, 0.6, 1], extrapolate: 'clamp' })
      : 1;
    return (
      <Animated.View style={[styles.swipeAction, styles.swipeLeft, { backgroundColor: accentColor, opacity }]}> 
        <MaterialIcons name={task.completed ? 'undo' : 'check'} size={18} color="#ffffff" />
        <ThemedText style={[styles.swipeActionText, { color: '#ffffff' }]}>
          {task.completed ? 'Uncomplete' : 'Complete'}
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
    <View style={[styles.rowContainer, { backgroundColor: cardColors.bg, borderColor: cardColors.border }]}>
      <Swipeable
        ref={(r) => { swipeRef = r; }}
        renderLeftActions={renderLeftActions}
        renderRightActions={renderRightActions}
        leftThreshold={56}
        rightThreshold={56}
        friction={2}
        overshootLeft={false}
        overshootRight={false}
        onSwipeableLeftOpen={() => { onToggle(task.id); swipeRef?.close(); }}
        onSwipeableRightOpen={() => { onDelete(task.id); swipeRef?.close(); }}
      >
        <TouchableOpacity
          accessibilityRole="button"
          accessibilityLabel={task.completed ? 'Mark as incomplete' : 'Mark as complete'}
          onPress={() => onToggle(task.id)}
          activeOpacity={0.7}
          style={styles.taskRow}
          onLayout={onLayout}
        >
          <View style={styles.iconButton}>
            <MaterialIcons
              name={task.completed ? 'check-box' : 'check-box-outline-blank'}
              size={24}
              color={task.completed ? '#16a34a' : '#9ca3af'}
            />
          </View>

          <View style={styles.taskTextContainer}>
            <ThemedText style={[styles.taskText, task.completed && styles.completedText]}>
              {task.description}
            </ThemedText>
          </View>

          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Delete task"
            onPress={() => onDelete(task.id)}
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

const styles = StyleSheet.create({
  rowContainer: {
    borderRadius: 8,
    borderWidth: 1,
    marginBottom: 8,
    overflow: 'hidden',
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
});

export default TaskRow;


