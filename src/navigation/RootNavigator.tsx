import React from 'react';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { RootStackParamList } from './types';
import { SplashScreen } from '../screens/SplashScreen';
import { HomeScreen } from '../screens/HomeScreen';
import { CreateRoomScreen } from '../screens/CreateRoomScreen';
import { JoinRoomScreen } from '../screens/JoinRoomScreen';
import { GuestRoomScreen } from '../screens/GuestRoomScreen';
import { HostPlayerScreen } from '../screens/HostPlayerScreen';
import { SongSearchScreen } from '../screens/SongSearchScreen';
import { SettingsScreen } from '../screens/SettingsScreen';

const Stack = createNativeStackNavigator<RootStackParamList>();

export const RootNavigator: React.FC = () => {
  return (
    <Stack.Navigator
      initialRouteName="Splash"
      screenOptions={{
        headerShown: false,
        animation: 'slide_from_right',
        contentStyle: { backgroundColor: '#0D0E15' },
        navigationBarColor: '#0D0E15',
        statusBarStyle: 'light',
      }}
    >
      <Stack.Screen name="Splash" component={SplashScreen} />
      <Stack.Screen name="Home" component={HomeScreen} />
      <Stack.Screen name="CreateRoom" component={CreateRoomScreen} />
      <Stack.Screen name="JoinRoom" component={JoinRoomScreen} />
      <Stack.Screen name="GuestRoom" component={GuestRoomScreen} />
      <Stack.Screen name="HostPlayer" component={HostPlayerScreen} />
      <Stack.Screen name="SongSearch" component={SongSearchScreen} />
      {/* Side drawer over a transparent modal: the host player stays mounted underneath, so the video keeps playing */}
      <Stack.Screen
        name="Settings"
        component={SettingsScreen}
        options={{
          presentation: 'transparentModal',
          animation: 'none', // SettingsScreen animates itself: slide in and out
          contentStyle: { backgroundColor: 'transparent' },
        }}
      />
    </Stack.Navigator>
  );
};
