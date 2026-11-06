import { useEffect, useState } from 'react';
import type { PublicSettings } from '../shared/types';
import { fetchSettings } from './api';
import { useRoute, navigate } from './lib/router';
import { Home } from './pages/Home';
import { Editor } from './pages/Editor';
import { SettingsModal } from './components/SettingsModal';
import { Toaster } from './components/Toaster';

export default function App() {
  const path = useRoute();
  const [settings, setSettings] = useState<PublicSettings | null>(null);
  const [settingsOpen, setSettingsOpen] = useState(false);

  useEffect(() => {
    fetchSettings()
      .then(setSettings)
      .catch(() => setSettings(null));
  }, []);

  useEffect(() => {
    if (path === '/' || path === '') document.title = 'SlideCraft · 把想法变成一场好演讲';
  }, [path]);

  const match = path.match(/^\/app\/([A-Za-z0-9_-]+)\/?$/);

  return (
    <>
      {match ? (
        <Editor id={match[1]} onOpenSettings={() => setSettingsOpen(true)} />
      ) : (
        <Home
          onOpenSettings={() => setSettingsOpen(true)}
          settingsHasKey={Boolean(settings?.hasKey)}
        />
      )}
      <SettingsModal
        open={settingsOpen}
        settings={settings}
        onClose={() => setSettingsOpen(false)}
        onSaved={setSettings}
      />
      <Toaster />
    </>
  );
}
