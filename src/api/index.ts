import type { AdventureApi } from './types';
import { mockAdventureApi } from './mocks/adventure';
import { createPersonalApi } from './personal';
import { createLiveApi } from './live';

const apiUrl = process.env.EXPO_PUBLIC_API_URL?.trim();
const transport = apiUrl ? createPersonalApi(apiUrl) : undefined;
export const adventureApi: AdventureApi = transport
  ? { ...transport.personal, ...createLiveApi(transport) }
  : mockAdventureApi;
