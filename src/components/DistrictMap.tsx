import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { MapContainer, TileLayer, Marker, ZoomControl, useMap } from 'react-leaflet';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { GestureHandling } from 'leaflet-gesture-handling';
import 'leaflet-gesture-handling/dist/leaflet-gesture-handling.css';
import Coastline from './Coastline';
import { Layers, LocateFixed } from 'lucide-react';
import { MAP_POLYGONS } from '../mapPolygons';
import type { District } from '../types';

L.Map.addInitHook('addHandler', 'gestureHandling', GestureHandling);

interface Props {
  districts: District[];
  size: keyof District['avgRent'];
  activeDistrict: District | null;
  onHoverDistrict: (d: District | null) => void;
  onSelectDistrict: (d: District) => void;
}

const names: Record<string, string> = {
  difc: 'DIFC', marina: 'Marina', downtown: 'Downtown', jlt: 'JLT', jvc: 'JVC',
  'internet-city': 'Internet City', 'silicon-oasis': 'Silicon Oasis', 'business-bay': 'Business Bay',
  'palm-jumeirah': 'Palm Jumeirah', 'al-quoz': 'Al Quoz', 'dubai-hills': 'Dubai Hills',
  'discovery-gardens': 'Disc. Gardens', 'al-barsha': 'Al Barsha', deira: 'Deira',
};

function markerIcon(id: string) {
  const pin = document.createElement('div');
  pin.className = 'marker-dot';
  const caption = document.createElement('span');
  caption.className = 'pin-caption';
  caption.textContent = names[id] || id;
  caption.setAttribute('aria-hidden', 'true');
  pin.dataset.district = id;
  pin.append(caption);
  return L.divIcon({ className: 'district-pin', html: pin, iconSize: [26, 26] });
}

// Keep neighbouring hit areas distinct at overview zoom. Recompute from
// Leaflet's original positions so offsets never accumulate after zooming.
function spaceTargets(pins: HTMLElement[]) {
  const targets = pins.map(pin => pin.parentElement!);
  for (const target of targets) target.style.translate = '';
  const original = targets.map(target => target.getBoundingClientRect());
  const points = original.map(({ x, y }) => ({ x, y }));
  for (let pass = 0; pass < 24; pass++) {
    let moved = false;
    for (let i = 0; i < points.length; i++) {
      const a = points[i];
      for (const b of points.slice(i + 1)) {
        const axis = Math.abs(a.x - b.x) > Math.abs(a.y - b.y) ? 'x' : 'y';
        const delta = a[axis] - b[axis];
        if (Math.abs(delta) >= 27) continue;
        const shift = Math.ceil((27 - Math.abs(delta)) / 2) * Math.sign(delta || 1);
        a[axis] += shift;
        b[axis] -= shift;
        moved = true;
      }
    }
    if (!moved) break;
  }
  targets.forEach((target, i) => {
    const dx = points[i].x - original[i].x;
    const dy = points[i].y - original[i].y;
    target.style.translate = `${dx}px ${dy}px`;
  });
}

// Reserve every point and control before positioning labels. Drop a label when all
// placements collide at this zoom level. The marker remains operable.
function placeLabels(container: HTMLElement) {
  const bounds = container.getBoundingClientRect();
  const pins = Array.from(container.querySelectorAll<HTMLElement>('.marker-dot'));
  spaceTargets(pins);
  const occupied = pins.map(pin => pin.getBoundingClientRect());
  const controls = container.parentElement?.querySelectorAll<HTMLElement>('.map-actions button, .leaflet-control, .map-key');
  controls?.forEach(element => occupied.push(element.getBoundingClientRect()));
  const captions = pins.map(pin => pin.querySelector<HTMLElement>('.pin-caption')!);
  const sizes = captions.map(label => [label.offsetWidth, label.offsetHeight]);
  captions.forEach((caption, i) => {
    const pin = occupied[i];
    const [w, h] = sizes[i];
    const cx = (pin.left + pin.right) / 2;
    const cy = (pin.top + pin.bottom) / 2;
    caption.style.visibility = 'hidden';
    const above = cy - h - 11;
    const below = cy + 11;
    const aligned = Math.max(bounds.left + 4, Math.min(cx - w / 2, bounds.right - w - 4));
    for (const [x, y] of [[aligned, above], [cx + 11, cy - h / 2],
      [cx - w - 11, cy - h / 2], [aligned, below], [cx - w, above], [cx, above],
      [cx - w, below], [cx, below], [cx + 9, below], [cx - w - 9, below],
      [cx + 9, above], [cx - w - 9, above]]) {
      if (x < bounds.left || x + w > bounds.right || y < bounds.top || y + h > bounds.bottom - 5) continue;
      if (occupied.some(r => x < r.right + 1 && x + w > r.left - 1 && y < r.bottom + 1 && y + h > r.top - 1)) continue;
      occupied.push(new DOMRect(x, y, w, h));
      caption.style.left = (x - pin.left - 2) + 'px';
      caption.style.top = (y - pin.top - 2) + 'px';
      caption.style.visibility = 'visible';
      break;
    }
  });
}

function FitResults({ districts, onSelectDistrict, onHoverDistrict }: Omit<Props, 'activeDistrict' | 'size'>) {
  const { t } = useTranslation();
  const map = useMap();
  useEffect(() => {
    const container = map.getContainer();
    container.setAttribute('role', 'region');
    container.setAttribute('aria-label', t('map_title'));
    container.setAttribute('aria-describedby', 'map-instructions');
    const centers = districts.map(d => MAP_POLYGONS[d.id].center);
    let frame = 0;
    function update() {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => placeLabels(container));
    }
    function fit() {
      map.invalidateSize({ animate: false });
      if (centers.length) map.fitBounds(centers, {
        paddingTopLeft: [40, 76], paddingBottomRight: [40, 46], maxZoom: 13, animate: false,
      });
      update();
    }
    document.fonts.ready.then(() => { if (container.isConnected) update(); });
    const markers = Array.from(container.querySelectorAll<HTMLElement>('.district-pin'));
    const listeners = new AbortController();
    for (const marker of markers) {
      const id = marker.querySelector<HTMLElement>('.marker-dot')?.dataset.district;
      const district = districts.find(d => d.id === id);
      if (!district) continue;
      const short = names[district.id];
      marker.setAttribute('aria-label', district.name.includes(short) ? district.name : short + ' · ' + district.name);
      const options = { signal: listeners.signal };
      marker.addEventListener('focus', () => onHoverDistrict(district), options);
      marker.addEventListener('blur', () => onHoverDistrict(null), options);
      marker.addEventListener('keydown', event => {
        if (event.key === 'Enter' || event.key === ' ') {
          event.preventDefault();
          event.stopPropagation();
          onSelectDistrict(district);
        }
      }, options);
    }
    const recenter = (event: L.LeafletMouseEvent) => map.panTo(event.latlng, { animate: false });
    map.on('click', recenter);
    map.on('refit', fit);
    map.on('moveend zoomend', update);
    const observer = new ResizeObserver(fit);
    observer.observe(container);
    fit();
    return () => {
      listeners.abort();
      map.off('click', recenter);
      map.off('refit', fit);
      observer.disconnect();
      map.off('moveend zoomend', update);
      cancelAnimationFrame(frame);
    };
  }, [map, districts, onSelectDistrict, onHoverDistrict, t]);
  return null;
}

export default function DistrictMap({ districts, size, activeDistrict, onHoverDistrict, onSelectDistrict }: Props) {
  const { t, i18n } = useTranslation();
  const [streets, setStreets] = useState(false);
  const [unavailable, setUnavailable] = useState(false);
  const map = useRef<L.Map>(null);
  useEffect(() => {
    map.current?.setMaxZoom(streets ? 18 : 13);
    if (map.current) placeLabels(map.current.getContainer());
  }, [streets, unavailable]);
  const icons = useMemo(() => new Map(districts.map(d => [d.id, markerIcon(d.id)])), [districts]);
  const active = districts.find(d => d.id === activeDistrict?.id);
  const preview = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    if (!active) return;
    const pin = icons.get(active.id)?.options.html;
    if (!(pin instanceof HTMLElement)) return;
    pin.classList.add('selected');
    // Keep the focused marker clear of its own preview.
    const card = preview.current;
    if (card) {
      card.style.top = '';
      card.style.bottom = '';
      const rect = card.getBoundingClientRect();
      const marker = pin.getBoundingClientRect();
      if (marker.bottom >= rect.top - 12 && marker.left <= rect.right + 12) {
        card.style.top = '4.5rem';
        card.style.bottom = 'auto';
      }
    }
    return () => pin.classList.remove('selected');
  }, [icons, active]);
  return (
    <div className="w-full h-full relative isolate bg-wash">
      <span className="sr-only" id="map-instructions">{t('map_instructions')}</span>
      <MapContainer ref={map} maxBounds={[[24.7,54.7],[25.6,55.8]]} zoomSnap={0.25} maxZoom={13} center={[25.14, 55.24]} zoom={11} minZoom={9} zoomControl={false}
        zoomAnimation={!matchMedia('(prefers-reduced-motion: reduce)').matches}
        className="w-full h-full z-0 !bg-wash" {...{ gestureHandling: true }}>
        <ZoomControl key={i18n.language} position="bottomright" zoomInTitle={t('zoom_in')} zoomOutTitle={t('zoom_out')} />
        {!streets && <Coastline />}
        {streets && <TileLayer
          eventHandlers={{ tileerror: () => { setStreets(false); setUnavailable(true); } }}
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
          url="https://tile.openstreetmap.org/{z}/{x}/{y}.png"
        />}
        {districts.map(d => (
          <Marker key={d.id} position={MAP_POLYGONS[d.id].center} title={d.name}
            icon={icons.get(d.id)} zIndexOffset={active === d ? 1000 : 0}
            eventHandlers={{
              mouseover: () => onHoverDistrict(d),
              click: () => onSelectDistrict(d),
            }}
          />
        ))}
        <FitResults districts={districts} onSelectDistrict={onSelectDistrict} onHoverDistrict={onHoverDistrict} />
      </MapContainer>
      <div className="map-actions">
        <button aria-pressed={streets} onClick={() => { setUnavailable(false); setStreets(!streets); }}>
          <Layers size={17} /> {t('streets')}
        </button>
        <button aria-label={t('recenter')} onClick={() => map.current?.fire('refit')}><LocateFixed size={19} /></button>
      </div>
      {!streets && <span role="status" className="map-key">{t(unavailable ? 'map_offline' : 'map_sketch')}</span>}
      {active && (
        <div ref={preview} className="map-summary absolute bottom-7 left-4 z-10 hidden lg:block bg-surface p-4 rounded-lg shadow-md">
          <strong>{active.name}</strong>
          <p className="text-sm text-muted">{t('modal_' + size)} · {active.avgRent[size] > 0
            ? active.avgRent[size].toLocaleString(i18n.language) + ' AED ' + t('modal_yr') : t('no_estimate')}</p>
          <p className="text-sm text-muted">{t('map_pet_friendly')} · {active.petSituation.friendlyRating}/5</p>
        </div>
      )}
    </div>
  );
}
