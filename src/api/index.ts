import type { AdventureApi } from './types';
import { mockAdventureApi } from './mocks/adventure';
import { createPersonalApi } from './personal';

const apiUrl = process.env.EXPO_PUBLIC_API_URL?.trim();
export const adventureApi: AdventureApi = apiUrl
  ? { ...mockAdventureApi, ...createPersonalApi(apiUrl) }
  : mockAdventureApi;
