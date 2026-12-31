import { useEffect, useState, type ComponentProps } from 'react';
import { useTranslation } from 'react-i18next';
import { Map as MapIcon } from 'lucide-react';

type MapComponent = typeof import('./DistrictMap').default;

// Keep Leaflet optional. A missing or slow map bundle must not block the directory or readers.
export default function MapPanel(props: ComponentProps<MapComponent>) {
  const { t } = useTranslation();
  const [MapView, setMapView] = useState<MapComponent>();
  const [failed, setFailed] = useState(false);
  const [attempt, setAttempt] = useState(0);
  useEffect(() => {
    let active = true;
    const timeout = setTimeout(() => setFailed(true), 10_000);
    import('./DistrictMap').then(
      module => { if (active) setMapView(() => module.default); },
      () => { if (active) setFailed(true); },
    ).finally(() => clearTimeout(timeout));
    return () => {
      active = false;
      clearTimeout(timeout);
    };
  }, [attempt]);

  if (MapView) return <MapView {...props} />;
  return <div className="map-status" role="status">
    {failed ? <>
      <MapIcon size={24} /> {t('map_unavailable')}
      <button className="reset" onClick={() => { setFailed(false); setAttempt(n => n + 1); }}>{t('retry')}</button>
    </> : <span className="pending">{t('loading')}</span>}
  </div>;
}
