import { useEffect } from 'react';
import { useStore } from './store';
import { TopBar } from './components/TopBar';
import { ViewNav } from './components/ViewNav';
import { DashboardView } from './components/DashboardView';
import { CalendarView } from './components/CalendarView';
import { KanbanView } from './components/KanbanView';
import { YtView } from './components/YtView';
import { OsmuView } from './components/OsmuView';
import { ModalSettings } from './components/ModalSettings';
import { ModalAdd } from './components/ModalAdd';
import { ModalDetail } from './components/ModalDetail';
import { ModalYtSchedule } from './components/ModalYtSchedule';
import { ModalTiming } from './components/ModalTiming';
import { ModalOsmuGen } from './components/ModalOsmuGen';
import { ToastProvider } from './components/Toast';
import './index.css';

function App() {
  const { load, view, gcpClientId } = useStore();

  useEffect(() => {
    load();

    try {
      const raw = sessionStorage.getItem('hblab_script_queue');
      if (raw) {
        const q = JSON.parse(raw);
        if (q?.length) {
          q.forEach((item: any) => {
            useStore.getState().addItem({
              id: 'ev_' + Date.now().toString(36) + Math.random().toString(36).slice(2, 5),
              title: item.topic, channel: 0,
              date: new Date().toISOString().slice(0, 10),
              time: '18:00', status: 'plan', osmu: 'longform', memo: 'FROM 00 RESEARCH'
            });
          });
          sessionStorage.removeItem('hblab_script_queue');
        }
      }
    } catch (e) {}
  }, []);

  useEffect(() => {
    if (gcpClientId) {
      setTimeout(() => {
        const w = window as any;
        if (w.gapi && !w.gapiReady) {
          w.gapi.load('client', async () => {
            try {
              await w.gapi.client.init({
                apiKey: useStore.getState().ytApiKey || undefined,
                discoveryDocs: ['https://www.googleapis.com/discovery/v1/apis/youtube/v3/rest'],
              });
              w.gapiReady = true;
            } catch (e) {}
          });
        }
      }, 1500);
    }
  }, [gcpClientId]);

  return (
    <div className="app">
      <TopBar />
      <ViewNav />
      <div style={{ position: 'relative', overflow: 'hidden' }}>
        <div style={{ display: view === 'dash' ? 'flex' : 'none', height: '100%', flexDirection: 'column', overflow: 'hidden' }}>
          <DashboardView />
        </div>
        <div style={{ display: view === 'cal' ? 'flex' : 'none', height: '100%', flexDirection: 'column', overflow: 'hidden' }}>
          <CalendarView />
        </div>
        <div style={{ display: view === 'kanban' ? 'flex' : 'none', height: '100%', flexDirection: 'column', overflow: 'hidden' }}>
          <KanbanView />
        </div>
        <div style={{ display: view === 'yt' ? 'flex' : 'none', height: '100%', flexDirection: 'column', overflow: 'hidden' }}>
          <YtView />
        </div>
        <div style={{ display: view === 'osmu' ? 'flex' : 'none', height: '100%', flexDirection: 'column', overflow: 'hidden' }}>
          <OsmuView />
        </div>
      </div>

      <ModalSettings />
      <ModalAdd />
      <ModalDetail />
      <ModalYtSchedule />
      <ModalTiming />
      <ModalOsmuGen />
      <ToastProvider />
    </div>
  );
}

export default App;
