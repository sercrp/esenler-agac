import { useEffect, useMemo, useRef, useCallback } from 'react'
import { MapContainer, TileLayer, GeoJSON, useMap } from 'react-leaflet'
import 'leaflet/dist/leaflet.css'
import L from 'leaflet'
import LayerControl, { BASEMAPS } from './LayerControl'

const CLASS_COLORS = ['#0f172a', '#064e3b', '#065f46', '#059669', '#10b981', '#34d399']
const CLASS_LABELS = ['Çok Düşük', 'Düşük', 'Orta', 'Yüksek', 'Çok Yüksek']

function jenksBreaks(rawValues, k) {
    const values = rawValues.filter(v => isFinite(v) && v > 0).sort((a, b) => a - b)
    if (values.length === 0) return new Array(k + 1).fill(0)
    if (values.length <= k) {
        const b = [values[0]]
        values.forEach(v => b.push(v))
        while (b.length <= k) b.push(b[b.length - 1])
        return b
    }
    const n = values.length
    const mat1 = Array.from({ length: n + 1 }, () => new Array(k + 1).fill(0))
    const mat2 = Array.from({ length: n + 1 }, () => new Array(k + 1).fill(Infinity))
    for (let i = 1; i <= k; i++) { mat1[1][i] = 1; mat2[1][i] = 0 }
    for (let l = 2; l <= n; l++) {
        let s1 = 0, s2 = 0, w = 0
        for (let m = 1; m <= l; m++) {
            const i3 = l - m + 1
            const val = values[i3 - 1]
            s2 += val * val; s1 += val; w++
            const v = s2 - (s1 * s1) / w
            if (i3 !== 1) {
                for (let j = 2; j <= k; j++) {
                    if (mat2[l][j] >= v + mat2[i3 - 1][j - 1]) {
                        mat1[l][j] = i3; mat2[l][j] = v + mat2[i3 - 1][j - 1]
                    }
                }
            }
        }
        mat1[l][1] = 1; mat2[l][1] = s2 - (s1 * s1) / w
    }
    const breaks = new Array(k + 1)
    breaks[k] = values[n - 1]; breaks[0] = values[0]
    let kk = n
    for (let j = k; j >= 2; j--) {
        const id = mat1[kk][j] - 2
        breaks[j - 1] = id >= 0 ? values[id] : values[0]
        kk = mat1[kk][j] - 1
    }
    return breaks
}

function getClassIndex(val, breaks) {
    if (!val || val <= 0 || !breaks || breaks[breaks.length - 1] === 0) return 0
    for (let i = 1; i < breaks.length; i++) { if (val <= breaks[i]) return i }
    return breaks.length - 1
}

function fmtLegend(val, metric) {
    if (!val || isNaN(val)) return '0'
    if (metric.includes('TREES') && !metric.includes('PER')) {
        if (val > 1e6) return (val / 1e6).toFixed(1) + 'M'
        if (val > 1e3) return (val / 1e3).toFixed(0) + 'K'
        return Math.round(val).toLocaleString('tr-TR')
    }
    if (metric.includes('HEIGHT') && !metric.includes('PER')) return val.toFixed(1) + 'm'
    return val.toFixed(4)
}

function Legend({ breaks, metric }) {
    return (
        <div className="map-legend">
            <div className="legend-title">Doğal Aralıklar (5 Sınıf)</div>
            <div className="legend-row">
                <span className="legend-swatch" style={{ background: CLASS_COLORS[0] }} />
                <span className="legend-label">Veri Yok</span>
            </div>
            {[1, 2, 3, 4, 5].map(i => (
                <div key={i} className="legend-row">
                    <span className="legend-swatch" style={{ background: CLASS_COLORS[i] }} />
                    <span className="legend-label">{CLASS_LABELS[i - 1]}</span>
                    <span className="legend-range">
                        {fmtLegend(breaks[i - 1], metric)} – {fmtLegend(breaks[i], metric)}
                    </span>
                </div>
            ))}
        </div>
    )
}

function FlyTo({ feature, trigger }) {
    const map = useMap()
    useEffect(() => {
        if (!feature?.geometry) return
        try {
            const bounds = L.geoJSON(feature).getBounds()
            if (bounds.isValid()) map.flyToBounds(bounds, { padding: [60, 60], duration: 0.8 })
        } catch (e) { }
    }, [trigger, map])
    return null
}

export default function MapView({
    geojson, metric, selectedFeature, onFeatureSelect,
    layers, onLayerToggle,
    basemap, onBasemapChange,
    flyTrigger,
}) {
    const breaks = useMemo(() => {
        if (!geojson) return new Array(6).fill(0)
        return jenksBreaks(geojson.features.map(f => f.properties[metric] ?? 0), 5)
    }, [geojson, metric])

    const selectedRef = useRef(selectedFeature)
    const layersRef   = useRef(layers)
    const breaksRef   = useRef(breaks)
    const metricRef   = useRef(metric)
    useEffect(() => { selectedRef.current = selectedFeature }, [selectedFeature])
    useEffect(() => { layersRef.current   = layers },          [layers])
    useEffect(() => { breaksRef.current   = breaks },          [breaks])
    useEffect(() => { metricRef.current   = metric },          [metric])

    const geoJsonRef = useRef()

    const getStyle = useCallback((feature) => {
        const val = feature?.properties?.[metricRef.current] ?? 0
        const classIdx = getClassIndex(val, breaksRef.current)
        const sel = selectedRef.current
        const isSelected = sel?.properties?.MAHALLEADI === feature?.properties?.MAHALLEADI
        return {
            fillColor:   CLASS_COLORS[classIdx],
            fillOpacity: isSelected ? 0.9 : (layersRef.current.boundaries ? 0.75 : 0),
            color:       isSelected ? '#ef4444' : 'rgba(255,255,255,0.08)',
            weight:      isSelected ? 3 : (layersRef.current.boundaries ? 0.5 : 0),
        }
    }, [])

    useEffect(() => {
        if (!geoJsonRef.current) return
        geoJsonRef.current.eachLayer(layer => layer.setStyle(getStyle(layer.feature)))
    }, [selectedFeature, layers, breaks, getStyle])

    const onEachFeature = useCallback((feature, layer) => {
        const p = feature.properties
        layer.bindPopup(`
            <div class="popup-title">${p.MAHALLEADI || '—'}</div>
            <div style="font-size:0.72rem;color:#64748b;margin-bottom:8px">${p.ILCEADI || ''} İlçesi</div>
            <div class="popup-grid">
                <div class="popup-item"><label>Alan</label><span>${p.AREA_M2 ? (p.AREA_M2 / 1e6).toFixed(3) + ' km²' : '—'}</span></div>
                <div class="popup-item"><label>Ort. Yükseklik</label><span>${p.FULL_AVG_HEIGHT?.toFixed(2) ?? '—'} m</span></div>
                <div class="popup-item"><label>Toplam Ağaç</label><span>${p.FULL_TREES > 1e3 ? (p.FULL_TREES / 1e3).toFixed(1) + 'K' : Math.round(p.FULL_TREES || 0)}</span></div>
                <div class="popup-item"><label>Ağaç / m²</label><span>${p.FULL_TREES_PER_M2?.toFixed(4) ?? '—'}</span></div>
                <div class="popup-item"><label>Yükseklik / m²</label><span>${p.FULL_HEIGHT_PER_M2?.toFixed(4) ?? '—'}</span></div>
            </div>
        `, { maxWidth: 280 })
        layer.on({
            click:     () => { onFeatureSelect(feature); layer.openPopup() },
            mouseover: (e) => { e.target.setStyle({ fillOpacity: 0.95, color: '#6ee7b7', weight: 2 }); e.target.bringToFront() },
            mouseout:  (e) => { e.target.setStyle(getStyle(feature)) },
        })
    }, [onFeatureSelect, getStyle])

    if (!geojson) return null

    return (
        <div style={{ height: '100%', position: 'relative' }}>
            <MapContainer
                center={[41.025, 28.895]}
                zoom={14}
                style={{ height: '100%', width: '100%', background: '#0b0f1a' }}
            >
                <TileLayer
                    key={basemap}
                    url={BASEMAPS.find(b => b.key === basemap)?.url ?? BASEMAPS[0].url}
                    attribution={BASEMAPS.find(b => b.key === basemap)?.attribution ?? ''}
                    maxZoom={19}
                />

                <GeoJSON
                    ref={geoJsonRef}
                    key={metric + String(layers.boundaries)}
                    data={geojson}
                    style={getStyle}
                    onEachFeature={onEachFeature}
                />

                <FlyTo feature={selectedFeature} trigger={flyTrigger} />
            </MapContainer>

            <Legend breaks={breaks} metric={metric} />
            <LayerControl
                layers={layers} onToggle={onLayerToggle}
                basemap={basemap} onBasemapChange={onBasemapChange}
            />
        </div>
    )
}
