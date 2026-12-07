import { useEffect, useState } from 'react';
import { initDb, useSettings } from './db';
import { RestProvider } from './timer';
import { Home } from './screens/Home';
import { DayScreen } from './screens/DayScreen';
import { Progress } from './screens/Progress';
import { Body } from './screens/Body';
import { SettingsScreen } from './screens/SettingsScreen';

const useHash = () => {
  const [h, setH] = useState(location.hash || '#/');
  useEffect(() => {
    const f = () => { setH(location.hash || '#/'); window.scrollTo(0, 0); };
    addEventListener('hashchange', f);
    return () => removeEventListener('hashchange', f);
  }, []);
  return h;
};

const NAV = [
  { h: '#/', icon: '🏠', t: 'الرئيسية' },
  { h: '#/progress', icon: '📈', t: 'التطور' },
  { h: '#/body', icon: '⚖️', t: 'الجسم' },
  { h: '#/settings', icon: '⚙️', t: 'الإعدادات' },
];

export default function App() {
  const [ready, setReady] = useState(false);
  useEffect(() => { initDb().finally(() => setReady(true)); }, []);
  const settings = useSettings();
  const hash = useHash();
  const go = (h: string) => { location.hash = h; };

  if (!ready || !settings) return <div className="screen"><p className="muted center">…</p></div>;

  const day = hash.match(/^#\/day\/(\d)/);
  let view;
  if (day) view = <DayScreen key={day[1]} dayId={+day[1]} settings={settings} go={go} />;
  else if (hash.startsWith('#/progress')) view = <Progress />;
  else if (hash.startsWith('#/body')) view = <Body settings={settings} />;
  else if (hash.startsWith('#/settings')) view = <SettingsScreen settings={settings} />;
  else view = <Home settings={settings} go={go} saved={hash.includes('saved=1')} />;

  const active = day ? '#/' : NAV.find((n) => n.h !== '#/' && hash.startsWith(n.h))?.h ?? '#/';
  return (
    <RestProvider>
      <main>{view}</main>
      <nav className="nav">
        {NAV.map((n) => (
          <a key={n.h} href={n.h} className={active === n.h ? 'on' : ''}><span aria-hidden>{n.icon}</span>{n.t}</a>
        ))}
      </nav>
    </RestProvider>
  );
}
