import type { AdventureApi } from './types';
import { mockAdventureApi } from './mocks/adventure';
import { createPersonalApi } from './personal';
import { createLiveApi } from './live';
import { getPushInstallation } from './pushInstallation';

const apiUrl = process.env.EXPO_PUBLIC_API_URL?.trim();
const transport = apiUrl ? createPersonalApi(apiUrl, getPushInstallation) : undefined;
export const syncPushDevice = transport?.syncPushDevice;
export const adventureApi: AdventureApi = transport
  ? { ...transport.personal, ...createLiveApi(transport) }
  : mockAdventureApi;
