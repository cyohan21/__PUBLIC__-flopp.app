import React, { useState } from 'react';
import { View, Text, TextInput, TouchableOpacity, StyleSheet } from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';

export interface PollData {
  question: string;
  options: { text: string }[];
  allowMultipleVotes: boolean;
}

interface PollCreatorProps {
  onPollChange: (poll: PollData | null) => void;
  isVisible?: boolean;
  onToggleVisibility?: () => void;
}

export default function PollCreator({ onPollChange, isVisible = true, onToggleVisibility }: PollCreatorProps) {
  const [question, setQuestion] = useState('');
  const [options, setOptions] = useState(['', '']);
  const [allowMultipleVotes, setAllowMultipleVotes] = useState(false);

  const updatePoll = (newQuestion: string = question, newOptions: string[] = options, allowMultiple: boolean = allowMultipleVotes) => {
    const validOptions = newOptions.filter(option => option.trim().length > 0);
    
    if (newQuestion.trim().length > 0 && validOptions.length >= 2) {
      onPollChange({
        question: newQuestion.trim(),
        options: validOptions.map(option => ({ text: option.trim() })),
        allowMultipleVotes: allowMultiple
      });
    } else {
      onPollChange(null);
    }
  };

  const handleQuestionChange = (text: string) => {
    setQuestion(text);
    updatePoll(text);
  };

  const handleOptionChange = (index: number, text: string) => {
    const newOptions = [...options];
    newOptions[index] = text;
    setOptions(newOptions);
    updatePoll(question, newOptions);
  };

  const addOption = () => {
    if (options.length < 4) {
      const newOptions = [...options, ''];
      setOptions(newOptions);
      updatePoll(question, newOptions);
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    }
  };

  const removeOption = (index: number) => {
    if (options.length > 2) {
      const newOptions = options.filter((_, i) => i !== index);
      setOptions(newOptions);
      updatePoll(question, newOptions);
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    }
  };

  const toggleMultipleVotes = () => {
    const newValue = !allowMultipleVotes;
    setAllowMultipleVotes(newValue);
    updatePoll(question, options, newValue);
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
  };

  const clearPoll = () => {
    setQuestion('');
    setOptions(['', '']);
    setAllowMultipleVotes(false);
    onPollChange(null);
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
  };

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <View style={styles.headerLeft}>
          <MaterialCommunityIcons name="poll" size={20} color="#6D28D9" />
          <Text style={styles.headerTitle}>Create Poll</Text>
        </View>
        <TouchableOpacity onPress={clearPoll} style={styles.closeButton}>
          <MaterialCommunityIcons name="refresh" size={20} color="#9ca3af" />
        </TouchableOpacity>
      </View>

      <View style={styles.content}>
        {/* Question Input */}
        <View style={styles.inputContainer}>
          <Text style={styles.label}>Question</Text>
          <TextInput
            style={styles.questionInput}
            placeholder="What's your question?"
            placeholderTextColor="#9ca3af"
            value={question}
            onChangeText={handleQuestionChange}
            maxLength={200}
            multiline
          />
          <Text style={styles.characterCount}>{question.length}/200</Text>
        </View>

        {/* Options */}
        <View style={styles.optionsContainer}>
          <Text style={styles.label}>Options</Text>
          {options.map((option, index) => (
            <View key={index} style={styles.optionContainer}>
              <View style={styles.optionInputContainer}>
                <Text style={styles.optionNumber}>{index + 1}</Text>
                <TextInput
                  style={styles.optionInput}
                  placeholder={`Option ${index + 1}`}
                  placeholderTextColor="#9ca3af"
                  value={option}
                  onChangeText={(text) => handleOptionChange(index, text)}
                  maxLength={100}
                />
              </View>
              {options.length > 2 && (
                <TouchableOpacity onPress={() => removeOption(index)} style={styles.removeOptionButton}>
                  <MaterialCommunityIcons name="close" size={16} color="#ef4444" />
                </TouchableOpacity>
              )}
            </View>
          ))}

          {options.length < 4 && (
            <TouchableOpacity style={styles.addOptionButton} onPress={addOption}>
              <MaterialCommunityIcons name="plus" size={16} color="#6D28D9" />
              <Text style={styles.addOptionText}>Add Option</Text>
            </TouchableOpacity>
          )}
        </View>

        {/* Settings */}
        <View style={styles.settingsContainer}>
          <TouchableOpacity style={styles.settingRow} onPress={toggleMultipleVotes}>
            <Text style={styles.settingLabel}>Allow multiple votes</Text>
            <View style={[styles.checkbox, allowMultipleVotes && styles.checkboxChecked]}>
              {allowMultipleVotes && (
                <MaterialCommunityIcons name="check" size={14} color="#fff" />
              )}
            </View>
          </TouchableOpacity>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    backgroundColor: '#1a1a1a',
    borderRadius: 12,
    padding: 16,
    marginVertical: 12,
    borderWidth: 1,
    borderColor: '#333',
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
  },
  headerLeft: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  headerTitle: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '600',
    marginLeft: 8,
  },
  closeButton: {
    padding: 4,
  },
  content: {
    gap: 16,
  },
  inputContainer: {
    gap: 8,
  },
  label: {
    color: '#fff',
    fontSize: 14,
    fontWeight: '500',
  },
  questionInput: {
    backgroundColor: '#333',
    color: '#fff',
    padding: 12,
    borderRadius: 8,
    fontSize: 16,
    minHeight: 80,
    textAlignVertical: 'top',
  },
  characterCount: {
    color: '#9ca3af',
    fontSize: 12,
    textAlign: 'right',
  },
  optionsContainer: {
    gap: 8,
  },
  optionContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  optionInputContainer: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#333',
    borderRadius: 8,
    paddingHorizontal: 12,
  },
  optionNumber: {
    color: '#9ca3af',
    fontSize: 14,
    fontWeight: '500',
    width: 20,
  },
  optionInput: {
    flex: 1,
    color: '#fff',
    fontSize: 14,
    paddingVertical: 12,
    paddingLeft: 8,
  },
  removeOptionButton: {
    padding: 8,
  },
  addOptionButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 8,
    gap: 6,
  },
  addOptionText: {
    color: '#6D28D9',
    fontSize: 14,
    fontWeight: '500',
  },
  settingsContainer: {
    paddingTop: 8,
    borderTopWidth: 1,
    borderTopColor: '#333',
  },
  settingRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  settingLabel: {
    color: '#fff',
    fontSize: 14,
  },
  checkbox: {
    width: 20,
    height: 20,
    borderWidth: 2,
    borderColor: '#6D28D9',
    borderRadius: 4,
    justifyContent: 'center',
    alignItems: 'center',
  },
  checkboxChecked: {
    backgroundColor: '#6D28D9',
  },
});