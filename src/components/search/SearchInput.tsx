import React, { useState, useRef } from 'react';
import { TextInput, TouchableOpacity, Pressable, Platform, StyleSheet } from 'react-native';
import { Box, Text, useTheme } from '../../theme';

interface SearchInputProps {
  value: string;
  onChangeText: (text: string) => void;
  placeholder?: string;
  onClear?: () => void;
  autoFocus?: boolean;
}

export const SearchInput: React.FC<SearchInputProps> = ({
  value,
  onChangeText,
  placeholder = 'Search karaoke title or artist...',
  onClear,
  autoFocus = false,
}) => {
  const theme = useTheme();
  const [isFocused, setIsFocused] = useState(false);
  const inputRef = useRef<TextInput>(null);

  return (
    <Pressable
      onPress={() => inputRef.current?.focus()}
      style={[
        styles.container,
        {
          borderColor: isFocused ? theme.colors.primary : theme.colors.surfaceBorderLight,
          backgroundColor: theme.colors.surfaceElevated,
        },
        isFocused && styles.focusedShadow,
      ]}
    >
      <Text fontSize={16} marginRight="s">
        🔍
      </Text>
      <TextInput
        ref={inputRef}
        style={[styles.input, { color: theme.colors.text }]}
        value={value}
        onChangeText={onChangeText}
        placeholder={placeholder}
        placeholderTextColor={theme.colors.textSubtle}
        autoCapitalize="none"
        autoCorrect={false}
        returnKeyType="search"
        maxLength={100}
        autoFocus={autoFocus}
        onFocus={() => setIsFocused(true)}
        onBlur={() => setIsFocused(false)}
        editable={true}
      />
      {value.length > 0 && onClear && (
        <TouchableOpacity onPress={onClear} style={styles.clearBtn} activeOpacity={0.7}>
          <Box
            width={24}
            height={24}
            borderRadius="full"
            backgroundColor="surfaceHighlight"
            alignItems="center"
            justifyContent="center"
          >
            <Text color="textMuted" fontSize={11} fontWeight="800">
              ✕
            </Text>
          </Box>
        </TouchableOpacity>
      )}
    </Pressable>
  );
};

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: 16,
    borderWidth: 1.5,
    paddingHorizontal: 14,
    height: 52,
    marginBottom: 12,
  },
  input: {
    flex: 1,
    fontSize: 15,
    fontWeight: '600',
    height: '100%',
    paddingVertical: Platform.OS === 'android' ? 6 : 10,
    paddingHorizontal: 4,
  },
  clearBtn: {
    padding: 4,
  },
  focusedShadow: {
    shadowColor: '#8B5CF6',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.35,
    shadowRadius: 8,
    elevation: 4,
  },
});
