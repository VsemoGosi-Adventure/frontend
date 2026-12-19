import { randomUUID } from 'expo-crypto';
import { getItemAsync, setItemAsync } from 'expo-secure-store';

const installationKey = 'avantura.push.installation';
let initializing: Promise<string> | undefined;

export async function getPushInstallation() {
  return initializing ? initializing : getItemAsync(installationKey);
}

export function ensurePushInstallation() {
  initializing ??= (async () => {
    const existing = await getItemAsync(installationKey);
    if (existing) return existing;
    const installation = randomUUID();
    await setItemAsync(installationKey, installation);
    return installation;
  })().catch((error: unknown) => {
    initializing = undefined;
    throw error;
  });
  return initializing;
}
