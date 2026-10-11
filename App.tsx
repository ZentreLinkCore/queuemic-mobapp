import React, { useEffect } from 'react';
import { Platform, View, Text, StyleSheet, ScrollView, TouchableOpacity } from 'react-native';
import { NavigationBar } from 'expo-navigation-bar';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { NavigationContainer, DarkTheme } from '@react-navigation/native';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { ThemeProvider } from '@shopify/restyle';
import { theme } from './src/theme';
import { RootNavigator } from './src/navigation/RootNavigator';
import { navigationRef } from './src/navigation/navigationRef';
import { VersionUpdateModal } from './src/components/common/VersionUpdateModal';

const queryClient = new QueryClient();

const navTheme = {
  ...DarkTheme,
  colors: {
    ...DarkTheme.colors,
    background: '#0D0E15',
    card: '#0D0E15',
    border: 'rgba(255, 255, 255, 0.08)',
    text: '#F8FAFC',
  },
};

class GlobalErrorBoundary extends React.Component<{ children: React.ReactNode }, { hasError: boolean; error: any }> {
  constructor(props: any) {
    super(props);
    this.state = { hasError: false, error: null };
  }

  static getDerivedStateFromError(error: any) {
    return { hasError: true, error };
  }

  componentDidCatch(error: any, errorInfo: any) {
    console.error('💥 [REACT ERROR BOUNDARY CAUGHT ERROR]:', error);
    console.error('📍 [ERROR COMPONENT STACK]:', errorInfo?.componentStack);
  }

  render() {
    if (this.state.hasError) {
      return (
        <View style={errorStyles.container}>
          <Text style={errorStyles.title}>⚠️ App Encountered An Error</Text>
          <Text style={errorStyles.subtitle}>Details captured for debugging:</Text>
          <ScrollView style={errorStyles.scroll}>
            <Text style={errorStyles.errorText}>
              {this.state.error?.name}: {this.state.error?.message}
            </Text>
            <Text style={errorStyles.stackText}>{this.state.error?.stack}</Text>
          </ScrollView>
          <TouchableOpacity
            style={errorStyles.button}
            onPress={() => this.setState({ hasError: false, error: null })}
          >
            <Text style={errorStyles.btnText}>🔄 Try Reload App</Text>
          </TouchableOpacity>
        </View>
      );
    }
    return this.props.children;
  }
}

export default function App() {
  console.log('📱 [App Component Rendering] Mounting Root Providers with Restyle Theme...');

  useEffect(() => {
    if (Platform.OS === 'android') {
      try {
        NavigationBar.setStyle('light');
      } catch (e) {
        console.warn('NavigationBar.setStyle error', e);
      }
    }
  }, []);

  return (
    <View style={{ flex: 1, backgroundColor: '#0D0E15' }}>
      {Platform.OS === 'android' && <NavigationBar style="light" />}
      <GlobalErrorBoundary>
        <ThemeProvider theme={theme}>
          <SafeAreaProvider style={{ flex: 1, backgroundColor: '#0D0E15' }}>
            <QueryClientProvider client={queryClient}>
              <NavigationContainer theme={navTheme} ref={navigationRef}>
                <StatusBar style="light" />
                <RootNavigator />
                <VersionUpdateModal />
              </NavigationContainer>
            </QueryClientProvider>
          </SafeAreaProvider>
        </ThemeProvider>
      </GlobalErrorBoundary>
    </View>
  );
}

const errorStyles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#0F0F1A',
    padding: 24,
    paddingTop: 60,
    justifyContent: 'center',
  },
  title: {
    fontSize: 22,
    fontWeight: '800',
    color: '#EF4444',
    marginBottom: 8,
  },
  subtitle: {
    fontSize: 14,
    color: '#9CA3AF',
    marginBottom: 16,
  },
  scroll: {
    backgroundColor: '#1E1E2E',
    padding: 16,
    borderRadius: 12,
    maxHeight: 400,
    marginBottom: 20,
    borderWidth: 1,
    borderColor: '#374151',
  },
  errorText: {
    color: '#F87171',
    fontWeight: '700',
    fontSize: 14,
    marginBottom: 8,
  },
  stackText: {
    color: '#D1D5DB',
    fontFamily: 'monospace',
    fontSize: 11,
    lineHeight: 16,
  },
  button: {
    backgroundColor: '#8B5CF6',
    padding: 16,
    borderRadius: 12,
    alignItems: 'center',
  },
  btnText: {
    color: '#FFFFFF',
    fontWeight: '800',
    fontSize: 16,
  },
});
