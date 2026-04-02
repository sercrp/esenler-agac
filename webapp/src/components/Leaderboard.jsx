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

export default function Leaderboard({ data, metric, metricLabel, onRowClick, selectedFeature }) {
    const maxVal = useMemo(() => {
        const vals = data.map(r => r[metric] ?? 0)
        return Math.max(...vals) || 1
    }, [data, metric])

    return (
        <div className="leaderboard">
            <div className="leaderboard-header">
                <span className="leaderboard-title">Sıralama</span>
                <span className="leaderboard-metric-label">{metricLabel}</span>
            </div>

            <div className="leaderboard-table-wrapper">
                <table className="leaderboard-table">
                    <thead>
                        <tr>
                            <th>#</th>
                            <th>Mahalle</th>
                            <th style={{ textAlign: 'right' }}>Değer</th>
                        </tr>
                    </thead>
                    <tbody>
                        {data.map((row, i) => {
                            const val = row[metric] ?? 0
                            const barPct = (val / maxVal) * 100
                            const isActive = selectedFeature?.properties?.MAHALLEADI === row.MAHALLEADI

                            let rankClass = ''
                            if (i === 0) rankClass = 'rank-num top1'
                            else if (i === 1) rankClass = 'rank-num top2'
                            else if (i === 2) rankClass = 'rank-num top3-only'
                            else rankClass = 'rank-num'

                            return (
                                <tr
                                    key={row.MAHALLEADI}
                                    className={`table-row ${isActive ? 'active' : ''}`}
                                    onClick={() => onRowClick({ properties: row })}
                                >
                                    <td><span className={rankClass}>
                                        {i === 0 ? '🥇' : i === 1 ? '🥈' : i === 2 ? '🥉' : i + 1}
                                    </span></td>
                                    <td>
                                        <div className="mahalle-name">{row.MAHALLEADI}</div>
                                        <div className="ilce-name">{row.ILCEADI}</div>
                                    </td>
                                    <td>
                                        <div className="metric-bar-wrap">
                                            <span className="metric-val">{fmt(val, metric)}</span>
                                            <div className="bar" style={{ width: `${barPct}%`, maxWidth: '60px' }}></div>
                                        </div>
                                    </td>
                                </tr>
                            )
                        })}
                    </tbody>
                </table>
            </div>
        </div>
    )
}
