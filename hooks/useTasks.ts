import { useEffect, useMemo, useRef, useState } from 'react';
import { Animated, Keyboard, LayoutAnimation, Platform, UIManager } from 'react-native';
import type { Task } from '@/types/task';
import { getStoredTasks, setStoredTasks } from '@/services/taskStorage';

type UndoEntry = { task: Task; index: number };

export function useTasks() {
  const [tasks, setTasks] = useState<Task[]>([]);
  const [draft, setDraft] = useState('');
  const [showCompleted, setShowCompleted] = useState(false);

  // Undo / toast state
  const [undoEntry, setUndoEntry] = useState<UndoEntry | null>(null);
  const [undoVisible, setUndoVisible] = useState(false);
  const undoTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const undoOpacity = useRef(new Animated.Value(0)).current;
  const [clearedItems, setClearedItems] = useState<UndoEntry[] | null>(null);
  const [undoMessage, setUndoMessage] = useState<string | null>(null);

  // layout animation enable on Android
  useEffect(() => {
    if (Platform.OS === 'android' && UIManager.setLayoutAnimationEnabledExperimental) {
      UIManager.setLayoutAnimationEnabledExperimental(true);
    }
  }, []);

  const UNDO_DURATION_MS = 2500;
  const FADE_IN_MS = 150;
  const FADE_OUT_MS = 200;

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

  function addTask() {
    const trimmed = draft.trim();
    if (!trimmed) return;
    const newTask: Task = { id: String(Date.now()), description: trimmed, completed: false };
    LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);
    setTasks((prev) => [...prev, newTask]);
    setDraft('');
    Keyboard.dismiss();
  }

  function toggleTaskCompletion(taskId: string) {
    LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);
    setTasks((prev) => prev.map((t) => (t.id === taskId ? { ...t, completed: !t.completed } : t)));
  }

  function showUndo(message: string) {
    setUndoMessage(message);
    setUndoVisible(true);
    if (undoTimerRef.current) clearTimeout(undoTimerRef.current);
    undoOpacity.stopAnimation();
    undoOpacity.setValue(0);
    Animated.timing(undoOpacity, { toValue: 1, duration: FADE_IN_MS, useNativeDriver: true }).start();
    undoTimerRef.current = setTimeout(() => {
      Animated.timing(undoOpacity, { toValue: 0, duration: FADE_OUT_MS, useNativeDriver: true }).start(() => {
        setUndoVisible(false);
        setUndoEntry(null);
        setClearedItems(null);
        setUndoMessage(null);
      });
    }, UNDO_DURATION_MS);
  }

  function showUndoToast(task: Task, index: number) {
    setUndoEntry({ task, index });
    const truncated = task.description.length > 40 ? task.description.slice(0, 40) + '…' : task.description;
    showUndo(`Deleted: ${truncated}`);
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
    const items: UndoEntry[] = [];
    tasks.forEach((t, i) => {
      if (t.completed) items.push({ task: t, index: i });
    });
    if (items.length > 0) {
      setClearedItems(items);
      showUndo(`Cleared ${items.length} completed ${items.length === 1 ? 'task' : 'tasks'}`);
    }
    setTasks((prev) => prev.filter((t) => !t.completed));
    setShowCompleted(false);
  }

  // hydration
  const hasHydrated = useRef(false);
  useEffect(() => {
    (async () => {
      const stored = await getStoredTasks();
      setTasks(stored);
      hasHydrated.current = true;
    })();
  }, []);

  // persistence
  useEffect(() => {
    if (!hasHydrated.current) return;
    setStoredTasks(tasks);
  }, [tasks]);

  // cleanup
  useEffect(() => {
    return () => {
      if (undoTimerRef.current) clearTimeout(undoTimerRef.current);
    };
  }, []);

  const undoComputedMessage = undoMessage ?? (undoEntry?.task
    ? `Deleted: ${undoEntry.task.description.length > 40 ? undoEntry.task.description.slice(0, 40) + '…' : undoEntry.task.description}`
    : 'Task deleted');

  return {
    // state
    tasks,
    draft,
    showCompleted,
    undoVisible,
    undoOpacity,
    undoMessage: undoComputedMessage,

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
  } as const;
}


