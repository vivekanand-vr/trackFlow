// Text shared to TrackFlow from another app's share menu.
import { useEffect } from 'react';
import { AppState } from 'react-native';
import TrackFlowFiles from '../../modules/trackflow-files';

// Calls onShared({ subject, text }) once for each share, including the one that started the app.
export const useShared = (onShared) => {
  useEffect(() => {
    const check = () => {
      const shared = TrackFlowFiles.takeShared();
      if (shared) onShared(shared);
    };
    check();
    const subscriptions = [
      TrackFlowFiles.addListener('onShared', check),
      AppState.addEventListener('change', (state) => { if (state === 'active') check(); }),
    ];
    return () => subscriptions.forEach(s => s.remove());
  }, [onShared]);
};
