import React, { useState } from 'react';
import { TextInput, TouchableOpacity, StyleSheet } from 'react-native';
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

  return (
    <Box
      flexDirection="row"
      alignItems="center"
      backgroundColor="surfaceElevated"
      borderRadius="xl"
      borderWidth={1.5}
      borderColor={isFocused ? 'primary' : 'surfaceBorderLight'}
      paddingHorizontal="m"
      height={52}
      marginBottom="m"
      style={isFocused ? styles.focusedShadow : undefined}
    >
      <Text fontSize={16} marginRight="s">
        🔍
      </Text>
      <TextInput
        style={[styles.input, { color: theme.colors.text }]}
        value={value}
        onChangeText={onChangeText}
        placeholder={placeholder}
        placeholderTextColor={theme.colors.textSubtle}
        autoCapitalize="none"
        autoCorrect={false}
        returnKeyType="search"
        autoFocus={autoFocus}
        onFocus={() => setIsFocused(true)}
        onBlur={() => setIsFocused(false)}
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
    </Box>
  );
};

const styles = StyleSheet.create({
  input: {
    flex: 1,
    fontSize: 15,
    fontWeight: '600',
    height: '100%',
  },
  clearBtn: {
    padding: 4,
  },
  focusedShadow: {
    shadowColor: '#8B5CF6',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.35,
    shadowRadius: 8,
  },
});
