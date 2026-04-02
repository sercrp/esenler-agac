const LAYERS = [
    { key: 'boundaries', label: 'Mahalle Sınırları', color: '#34d399' },
]

export const BASEMAPS = [
    {
        key: 'dark',
        label: 'Karanlık',
        url: 'https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png',
        attribution: '&copy; CartoDB',
    },
    {
        key: 'satellite',
        label: 'Uydu',
        url: 'https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}',
        attribution: '&copy; Esri',
    },
    {
        key: 'light',
        label: 'Açık',
        url: 'https://{s}.basemaps.cartocdn.com/light_all/{z}/{x}/{y}{r}.png',
        attribution: '&copy; CartoDB',
    },
    {
        key: 'osm',
        label: 'OSM',
        url: 'https://tile.openstreetmap.org/{z}/{x}/{y}.png',
        attribution: '&copy; OpenStreetMap',
    },
    {
        key: 'topo',
        label: 'Topoğrafik',
        url: 'https://{s}.tile.opentopomap.org/{z}/{x}/{y}.png',
        attribution: '&copy; OpenTopoMap',
    },
]

export default function LayerControl({ layers, onToggle, basemap, onBasemapChange }) {
    return (
        <div className="layer-control">
            <div className="layer-control-title">Katmanlar</div>
            {LAYERS.map(({ key, label, color }) => {
                const on = layers[key]
                return (
                    <div key={key} className="layer-row" onClick={() => onToggle(key)}>
                        <span className="layer-dot" style={{ background: on ? color : '#334155' }} />
                        <span className={`layer-label ${on ? 'on' : 'off'}`}>{label}</span>
                        <div className={`layer-toggle ${on ? 'on' : ''}`}>
                            <div className="toggle-knob" />
                        </div>
                    </div>
                )
            })}

            <div className="layer-control-title" style={{ marginTop: 12 }}>Altlık Harita</div>
            <div className="basemap-grid">
                {BASEMAPS.map(b => (
                    <button
                        key={b.key}
                        className={`basemap-btn ${basemap === b.key ? 'active' : ''}`}
                        onClick={() => onBasemapChange(b.key)}
                    >
                        {b.label}
                    </button>
                ))}
            </div>
        </div>
    )
}
