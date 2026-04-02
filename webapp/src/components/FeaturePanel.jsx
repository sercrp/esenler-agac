function fmt(val, type) {
    if (val == null || val === 0) return '—'
    if (type === 'area') return (val / 1e6).toFixed(3) + ' km²'
    if (type === 'trees') {
        if (val > 1e6) return (val / 1e6).toFixed(2) + 'M'
        if (val > 1e3) return (val / 1e3).toFixed(1) + 'K'
        return Math.round(val).toLocaleString('tr-TR')
    }
    if (type === 'height') return val.toFixed(2) + ' m'
    if (type === 'density') return val.toFixed(5)
    return String(val)
}

const ROWS = [
    { label: 'Alan',            key: 'AREA_M2',            type: 'area' },
    { label: 'Ort. Yükseklik',  key: 'FULL_AVG_HEIGHT',    type: 'height' },
    { label: 'Toplam Ağaç',     key: 'FULL_TREES',         type: 'trees' },
    { label: 'Ağaç / m²',       key: 'FULL_TREES_PER_M2',  type: 'density' },
    { label: 'Yük. / m²',       key: 'FULL_HEIGHT_PER_M2', type: 'density' },
]

export default function FeaturePanel({ feature, onClose }) {
    if (!feature) return null
    const p = feature.properties

    return (
        <div className="feature-panel">
            <div className="fp-header">
                <div>
                    <div className="fp-name">{p.MAHALLEADI}</div>
                    <div className="fp-district">{p.ILCEADI} İlçesi</div>
                </div>
                <button className="fp-close" onClick={onClose} title="Kapat">✕</button>
            </div>
            <div className="fp-grid">
                {ROWS.map(({ label, key, type }) => (
                    <div key={key} className="fp-item">
                        <div className="fp-label">{label}</div>
                        <div className="fp-value">{fmt(p[key], type)}</div>
                    </div>
                ))}
            </div>
        </div>
    )
}
