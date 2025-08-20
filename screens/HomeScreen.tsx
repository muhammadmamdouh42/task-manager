import MaterialIcons from '@expo/vector-icons/MaterialIcons';
import React, { useMemo, useState } from 'react';
import {
  FlatList,
  LayoutAnimation,
  Platform,
  Pressable,
  StyleSheet,
  TextInput,
  View,
  useWindowDimensions,
  type LayoutChangeEvent,
} from 'react-native';

import { ThemedText } from '@/components/ThemedText';
import { ThemedView } from '@/components/ThemedView';
import { Colors } from '@/constants/Colors';
import { useColorScheme } from '@/hooks/useColorScheme';
import { useTasks } from '@/hooks/useTasks';
import TaskRow from '@/components/tasks/TaskRow';
import UndoToast from '@/components/tasks/UndoToast';
import type { Task } from '@/types/task';

export default function HomeScreen() {
  const colorScheme = useColorScheme();
  const palette = Colors[colorScheme ?? 'light'];
  const accentColor = colorScheme === 'dark' ? '#3b82f6' : palette.tint;

  const {
    // state
    tasks,
    draft,
    showCompleted,
    undoVisible,
    undoOpacity,
    undoMessage,

    // derived
    remainingCount,
    completedCount,
    incompleteTasks,
    completeTasks,

    // setters
    setDraft,
    setShowCompleted,

    // actions
    addTask,
    toggleTaskCompletion,
    deleteTask,
    clearCompletedTasks,
    handleUndo,

    // animations
    expandCollapseAnimation,
  } = useTasks();

  const { height: windowHeight } = useWindowDimensions();
  const completedMaxHeight = Math.max(140, Math.floor(windowHeight * 0.4));
  const [completedRowHeight, setCompletedRowHeight] = useState<number | null>(null);
  const completedVisibleRows = 3;
  const baseRowHeightEstimate = 56;
  // Include vertical spacing and borders so 3 rows are fully visible
  const completedRowGap = 8; // matches `rowContainer.marginBottom`
  const rowBorderExtra = 2; // top + bottom borders in `rowContainer`
  const perRowHeight = (completedRowHeight ?? baseRowHeightEstimate) + rowBorderExtra;
  const completedContainerHeight = Math.min(
    completedMaxHeight,
    Math.ceil(perRowHeight * completedVisibleRows + completedRowGap * (completedVisibleRows - 1))
  );

  const inputColors = useMemo(() => ({
    bg: colorScheme === 'dark' ? '#1f2937' : '#ffffff',
    border: colorScheme === 'dark' ? '#374151' : '#e5e7eb',
    text: palette.text,
    placeholder: '#9ca3af',
  } as const), [colorScheme, palette.text]);

  const cardColors = useMemo(() => ({
    bg: colorScheme === 'dark' ? '#1f2937' : '#ffffff',
    border: inputColors.border,
  } as const), [colorScheme, inputColors.border]);

  const deleteColors = useMemo(() => ({
    bg: colorScheme === 'dark' ? 'rgba(239,68,68,0.12)' : 'rgba(239,68,68,0.06)',
    border: colorScheme === 'dark' ? 'rgba(239,68,68,0.30)' : 'rgba(239,68,68,0.18)',
    icon: colorScheme === 'dark' ? '#f87171' : '#dc2626',
  } as const), [colorScheme]);

  function renderTask(item: Task, onLayout?: (e: LayoutChangeEvent) => void) {
    return (
      <TaskRow
        task={item}
        onToggle={toggleTaskCompletion}
        onDelete={deleteTask}
        cardColors={cardColors}
        deleteColors={deleteColors}
        accentColor={accentColor}
        onLayout={onLayout}
      />
    );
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
        renderItem={({ item }) => renderTask(item)}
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
            <ThemedText style={[styles.completedHeader, { color: palette.icon }]}>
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
              <MaterialIcons name={showCompleted ? 'expand-less' : 'expand-more'} size={20} color={palette.icon} />
            </View>
          </Pressable>
          {showCompleted && (
            <View style={[styles.completedContainer, { height: completedContainerHeight }]}> 
              <FlatList
                data={completeTasks}
                keyExtractor={(item) => item.id}
                renderItem={({ item, index }) =>
                  renderTask(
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

      <UndoToast
        visible={undoVisible}
        message={undoMessage}
        opacity={undoOpacity}
        cardColors={cardColors}
        accentColor={accentColor}
        onUndo={handleUndo}
      />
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
});


