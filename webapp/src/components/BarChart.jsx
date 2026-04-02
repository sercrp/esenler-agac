import { useMemo } from 'react'

function fmt(val, metric) {
    if (val == null || isNaN(val) || val === 0) return '—'
    if (metric.includes('TREES') && !metric.includes('PER')) {
        if (val > 1e6) return (val / 1e6).toFixed(2) + 'M'
        if (val > 1e3) return (val / 1e3).toFixed(1) + 'K'
        return Math.round(val).toLocaleString('tr-TR')
    }
    if (metric.includes('HEIGHT') && !metric.includes('PER')) return val.toFixed(2) + ' m'
    return val.toFixed(4)
}

export default function BarChart({ data, metric, metricLabel, onRowClick, selectedFeature }) {
    const maxVal = useMemo(() => {
        const vals = data.map(r => r[metric] ?? 0)
        return Math.max(...vals) || 1
    }, [data, metric])

    return (
        <div className="barchart">
            <div className="barchart-header">
                <span className="barchart-metric">{metricLabel}</span>
                <span className="barchart-count">{data.length} mahalle</span>
            </div>
            <div className="barchart-list">
                {data.map((row, i) => {
                    const val = row[metric] ?? 0
                    const pct = (val / maxVal) * 100
                    const isActive = selectedFeature?.properties?.MAHALLEADI === row.MAHALLEADI

                    return (
                        <div
                            key={row.MAHALLEADI}
                            className={`bc-row ${isActive ? 'active' : ''}`}
                            onClick={() => onRowClick({ properties: row })}
                        >
                            <span className="bc-rank">{i + 1}</span>
                            <div className="bc-info">
                                <span className="bc-name">{row.MAHALLEADI}</span>
                                <span className="bc-ilce">{row.ILCEADI}</span>
                            </div>
                            <div className="bc-bar-area">
                                <div
                                    className="bc-bar"
                                    style={{ width: `${pct}%` }}
                                />
                                <span className="bc-val">{fmt(val, metric)}</span>
                            </div>
                        </div>
                    )
                })}
            </div>
        </div>
    )
}
