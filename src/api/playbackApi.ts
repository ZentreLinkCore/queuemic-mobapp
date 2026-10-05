import { apiClient } from './client';
import { PlaybackSession, PlaybackState, ApiResponse } from '../types';

export const playbackApi = {
  /**
   * GET /api/v1/rooms/{code}/playback
   */
  async getPlaybackState(roomCode: string): Promise<ApiResponse<PlaybackSession>> {
    const response = await apiClient.get<ApiResponse<PlaybackSession>>(`/rooms/${roomCode}/playback`);
    return response.data;
  },

  /**
   * POST /api/v1/rooms/{code}/playback/state
   */
  async updatePlaybackState(roomCode: string, state: PlaybackState, currentTimeSeconds: number = 0): Promise<ApiResponse<{ success: boolean }>> {
    const response = await apiClient.post<ApiResponse<{ success: boolean }>>(
      `/rooms/${roomCode}/playback/state`,
      {
        state,
        current_time_seconds: currentTimeSeconds,
      }
    );
    return response.data;
  },

  /**
   * POST /api/v1/rooms/{code}/playback/next
   */
  async nextSong(roomCode: string): Promise<ApiResponse<{ success: boolean; data: any }>> {
    const response = await apiClient.post<ApiResponse<{ success: boolean; data: any }>>(
      `/rooms/${roomCode}/playback/next`
    );
    return response.data;
  },

  /**
   * POST /api/v1/rooms/{code}/playback/skip
   */
  async skipSong(roomCode: string): Promise<ApiResponse<{ success: boolean; data: any }>> {
    const response = await apiClient.post<ApiResponse<{ success: boolean; data: any }>>(
      `/rooms/${roomCode}/playback/skip`
    );
    return response.data;
  },
};
