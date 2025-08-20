import AsyncStorage from '@react-native-async-storage/async-storage';
import type { Task } from '@/types/task';

const TASKS_KEY = 'TASKS';

export async function getStoredTasks(): Promise<Task[]> {
  try {
    const raw = await AsyncStorage.getItem(TASKS_KEY);
    if (!raw) return [];
    const parsed: unknown = JSON.parse(raw);
    if (Array.isArray(parsed)) return parsed as Task[];
    return [];
  } catch {
    return [];
  }
}

export async function setStoredTasks(tasks: Task[]): Promise<void> {
  try {
    await AsyncStorage.setItem(TASKS_KEY, JSON.stringify(tasks));
  } catch {
    // ignore
  }
}


