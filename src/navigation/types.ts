export type RootStackParamList = {
  Splash: undefined;
  Home: undefined;
  CreateRoom: undefined;
  JoinRoom: undefined;
  GuestRoom: { roomCode: string };
  HostPlayer: { roomCode: string };
  SongSearch: { roomCode: string };
  Settings: { roomCode: string };
};
