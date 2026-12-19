import { useEffect, useState } from 'react';
import { Network, type ConnectionStatus } from '@capacitor/network';
import { isNativePlatform } from './platform';

export interface NetworkState {
  connected: boolean;
  connectionType: string;
}

export async function getNetworkStatus(): Promise<NetworkState> {
  if (isNativePlatform()) {
    try {
      const status = await Network.getStatus();
      return { connected: status.connected, connectionType: status.connectionType };
    } catch {
      /* Fallback to navigator.onLine below. */
    }
  }
  const connected = typeof navigator !== 'undefined' ? navigator.onLine : true;
  return { connected, connectionType: connected ? 'unknown' : 'none' };
}

export function useNetworkStatus(): NetworkState {
  const [state, setState] = useState<NetworkState>(() => ({
    connected: typeof navigator !== 'undefined' ? navigator.onLine : true,
    connectionType: typeof navigator !== 'undefined' && !navigator.onLine ? 'none' : 'unknown',
  }));

  useEffect(() => {
    let active = true;
    void getNetworkStatus().then((initial) => {
      if (active) setState(initial);
    });

    const onOnline = () => setState((prev) => ({ ...prev, connected: true }));
    const onOffline = () => setState({ connected: false, connectionType: 'none' });
    window.addEventListener('online', onOnline);
    window.addEventListener('offline', onOffline);

    let listenerHandle: { remove: () => Promise<void> } | undefined;
    if (isNativePlatform()) {
      void Network.addListener('networkStatusChange', (status: ConnectionStatus) => {
        if (active) {
          setState({ connected: status.connected, connectionType: status.connectionType });
        }
      }).then((handle) => {
        listenerHandle = handle;
      });
    }

    return () => {
      active = false;
      window.removeEventListener('online', onOnline);
      window.removeEventListener('offline', onOffline);
      void listenerHandle?.remove();
    };
  }, []);

  return state;
}
