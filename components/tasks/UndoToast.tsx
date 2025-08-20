import React from 'react';
import { Animated, StyleSheet, TouchableOpacity, View } from 'react-native';
import { ThemedText } from '@/components/ThemedText';

type Props = {
  visible: boolean;
  message: string;
  opacity: Animated.Value;
  cardColors: { bg: string; border: string };
  accentColor: string;
  onUndo: () => void;
};

export function UndoToast({ visible, message, opacity, cardColors, accentColor, onUndo }: Props) {
  if (!visible) return null;
  return (
    <Animated.View
      accessibilityRole="alert"
      style={[styles.undoToast, { backgroundColor: cardColors.bg, borderColor: cardColors.border }, { opacity }]}
    >
      <ThemedText style={styles.undoText}>{message}</ThemedText>
      <TouchableOpacity accessibilityRole="button" accessibilityLabel="Undo action" onPress={onUndo} style={styles.undoButton} activeOpacity={0.7}>
        <ThemedText type="defaultSemiBold" style={[styles.undoButtonText, { color: accentColor }]}>Undo</ThemedText>
      </TouchableOpacity>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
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
});

export default UndoToast;


