import { useMemo } from 'react'

function fmt(val, metric) {
    if (val == null || isNaN(val)) return '—'
    if (metric.includes('TREES') && !metric.includes('PER')) {
        if (val > 1e6) return (val / 1e6).toFixed(2) + 'M'
        if (val > 1e3) return (val / 1e3).toFixed(1) + 'K'
        return Math.round(val).toLocaleString('tr-TR')
    }
    if (metric.includes('HEIGHT') && !metric.includes('PER')) return val.toFixed(2) + ' m'
    return val.toFixed(4)
}

export default function MetricCards({ ranking, metric }) {
    const stats = useMemo(() => {
        if (!ranking.length) return null
        const vals = ranking.map(r => r[metric] ?? 0).filter(v => v > 0)
        const trees = ranking.map(r => r.FULL_TREES ?? 0)
        return {
            avg: vals.length ? vals.reduce((a, b) => a + b, 0) / vals.length : 0,
            max: Math.max(...vals),
            totalTrees: trees.reduce((a, b) => a + b, 0),
            maxNeigh: ranking[0]?.MAHALLEADI ?? '—',
            count: ranking.length,
        }
    }, [ranking, metric])

    if (!stats) return null

    return (
        <div className="metric-cards">
            <div className="card">
                <div className="card-label">En Yüksek</div>
                <div className="card-value">{fmt(stats.max, metric)}</div>
                <div className="card-sub">{stats.maxNeigh}</div>
            </div>
            <div className="card">
                <div className="card-label">Ortalama</div>
                <div className="card-value">{fmt(stats.avg, metric)}</div>
                <div className="card-sub">{stats.count} mahalle</div>
            </div>
            <div className="card">
                <div className="card-label">Toplam Ağaç</div>
                <div className="card-value">
                    {stats.totalTrees > 1e6
                        ? (stats.totalTrees / 1e6).toFixed(1) + 'M'
                        : (stats.totalTrees / 1e3).toFixed(0) + 'K'}
                </div>
                <div className="card-sub">Tüm mahalleler</div>
            </div>
        </div>
    )
}
