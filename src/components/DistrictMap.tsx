import { useEffect, useMemo } from 'react';
import { useTranslation } from 'react-i18next';
import { MapContainer, TileLayer, Marker, ZoomControl, useMap } from 'react-leaflet';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { GestureHandling } from 'leaflet-gesture-handling';
import 'leaflet-gesture-handling/dist/leaflet-gesture-handling.css';
import { MAP_POLYGONS } from '../mapPolygons';
import type { District } from '../types';

L.Map.addInitHook('addHandler', 'gestureHandling', GestureHandling);

interface Props {
  districts: District[];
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
  pin.append(caption);
  return L.divIcon({ className: 'district-pin', html: pin, iconSize: [26, 26] });
}

// Reserve every point before positioning labels. Drop a label when all four
// placements collide at this zoom level. The marker remains operable.
function placeLabels(container: HTMLElement) {
  const bounds = container.getBoundingClientRect();
  const pins = Array.from(container.querySelectorAll<HTMLElement>('.marker-dot'));
  const occupied = pins.map(pin => pin.getBoundingClientRect());
  const captions = pins.map(pin => pin.querySelector<HTMLElement>('.pin-caption')!);
  const sizes = captions.map(label => [label.offsetWidth, label.offsetHeight]);
  captions.forEach((caption, i) => {
    const pin = occupied[i];
    const [w, h] = sizes[i];
    const cx = (pin.left + pin.right) / 2;
    const cy = (pin.top + pin.bottom) / 2;
    caption.style.visibility = 'hidden';
    for (const [x, y] of [[cx - w / 2, cy - h - 10], [cx + 10, cy - h / 2],
      [cx - w - 10, cy - h / 2], [cx - w / 2, cy + 10]]) {
      if (x < bounds.left || x + w > bounds.right || y < bounds.top || y + h > bounds.bottom - 20) continue;
      if (occupied.some(r => x < r.right + 1 && x + w > r.left - 1 && y < r.bottom + 1 && y + h > r.top - 1)) continue;
      occupied.push(new DOMRect(x, y, w, h));
      caption.style.left = (x - pin.left - 2) + 'px';
      caption.style.top = (y - pin.top - 2) + 'px';
      caption.style.visibility = 'visible';
      break;
    }
  });
}

function FitResults({ districts }: { districts: District[] }) {
  const map = useMap();
  useEffect(() => {
    const container = map.getContainer();
    const centers = districts.map(d => MAP_POLYGONS[d.id].center);
    let frame = 0;
    function update() {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => placeLabels(container));
    }
    function fit() {
      map.invalidateSize({ animate: false });
      if (centers.length) map.fitBounds(centers, {
        paddingTopLeft: [40, 40], paddingBottomRight: [40, 46], maxZoom: 13, animate: false,
      });
      update();
    }
    map.on('moveend zoomend', update);
    const observer = new ResizeObserver(fit);
    observer.observe(container);
    fit();
    return () => {
      observer.disconnect();
      map.off('moveend zoomend', update);
      cancelAnimationFrame(frame);
    };
  }, [map, districts]);
  return null;
}

export default function DistrictMap({ districts, activeDistrict, onHoverDistrict, onSelectDistrict }: Props) {
  const { t, i18n } = useTranslation();
  const icons = useMemo(() => new Map(districts.map(d => [d.id, markerIcon(d.id)])), [districts]);
  const active = districts.find(d => d.id === activeDistrict?.id);
  useEffect(() => {
    if (!active) return;
    const pin = icons.get(active.id)?.options.html;
    if (!(pin instanceof HTMLElement)) return;
    pin.classList.add('selected');
    return () => pin.classList.remove('selected');
  }, [icons, active]);
  return (
    <div className="w-full h-full relative isolate bg-wash">
      <MapContainer center={[25.14, 55.24]} zoom={11} zoomControl={false}
        className="w-full h-full z-0 !bg-wash" {...{ gestureHandling: true }}>
        <ZoomControl position="bottomright" />
        <TileLayer
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
          url="https://tile.openstreetmap.org/{z}/{x}/{y}.png"
        />
        {districts.map(d => (
          <Marker key={d.id} position={MAP_POLYGONS[d.id].center} title={d.name}
            icon={icons.get(d.id)} zIndexOffset={active === d ? 1000 : 0}
            eventHandlers={{
              mouseover: () => onHoverDistrict(d),
              mouseout: () => onHoverDistrict(null),
              click: () => onSelectDistrict(d),
            }}
          />
        ))}
        <FitResults districts={districts} />
      </MapContainer>
      {active && (
        <div className="pointer-events-none absolute bottom-7 left-4 z-10 hidden lg:block bg-surface p-4 rounded-lg shadow-md">
          <strong>{active.name}</strong>
          <p className="text-sm text-muted">{t('price')} · {active.avgRent.bed1.toLocaleString(i18n.language)} AED</p>
          <p className="text-sm text-muted">{t('map_pet_friendly')} · {active.petSituation.friendlyRating}/5</p>
        </div>
      )}
    </div>
  );
}
