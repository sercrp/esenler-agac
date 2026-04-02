import { useState, useMemo } from 'react'

const COLUMNS = [
    { key: 'MAHALLEADI',         label: 'Mahalle' },
    { key: 'ILCEADI',            label: 'İlçe' },
    { key: 'AREA_M2',            label: 'Alan (m²)',     fmt: v => v ? (v / 1e6).toFixed(3) + ' km²' : '—' },
    { key: 'FULL_TREES',         label: 'Ağaç Sayısı',   fmt: v => v > 1e6 ? (v / 1e6).toFixed(2) + 'M' : v > 1e3 ? (v / 1e3).toFixed(1) + 'K' : Math.round(v || 0).toLocaleString('tr-TR') },
    { key: 'FULL_AVG_HEIGHT',    label: 'Ort. Yük. (m)', fmt: v => v?.toFixed(2) ?? '—' },
    { key: 'FULL_TREES_PER_M2',  label: 'Ağaç/m²',      fmt: v => v?.toFixed(5) ?? '—' },
    { key: 'FULL_HEIGHT_PER_M2', label: 'Yük./m²',      fmt: v => v?.toFixed(5) ?? '—' },
]

export default function RawData({ geojson, onRowClick, selectedFeature }) {
    const [search, setSearch] = useState('')
    const [sortKey, setSortKey] = useState('MAHALLEADI')
    const [sortAsc, setSortAsc] = useState(true)

    const rows = useMemo(() => {
        if (!geojson) return []
        return geojson.features.map(f => f.properties)
    }, [geojson])

    const filtered = useMemo(() => {
        const q = search.toLowerCase()
        const result = rows.filter(r =>
            !q || r.MAHALLEADI?.toLowerCase().includes(q)
        )
        result.sort((a, b) => {
            const va = a[sortKey] ?? ''
            const vb = b[sortKey] ?? ''
            if (typeof va === 'number') return sortAsc ? va - vb : vb - va
            return sortAsc
                ? String(va).localeCompare(String(vb), 'tr')
                : String(vb).localeCompare(String(va), 'tr')
        })
        return result
    }, [rows, search, sortKey, sortAsc])

    function toggleSort(key) {
        if (sortKey === key) setSortAsc(a => !a)
        else { setSortKey(key); setSortAsc(true) }
    }

    return (
        <div className="rawdata">
            <div className="rawdata-search">
                <input
                    placeholder="Mahalle ara…"
                    value={search}
                    onChange={e => setSearch(e.target.value)}
                />
                <span className="rawdata-count">{filtered.length} satır</span>
            </div>
            <div className="rawdata-table-wrap">
                <table className="rawdata-table">
                    <thead>
                        <tr>
                            {COLUMNS.map(col => (
                                <th key={col.key} onClick={() => toggleSort(col.key)}>
                                    {col.label}
                                    {sortKey === col.key ? (sortAsc ? ' ↑' : ' ↓') : ''}
                                </th>
                            ))}
                        </tr>
                    </thead>
                    <tbody>
                        {filtered.map((row, i) => {
                            const isActive = selectedFeature?.properties?.MAHALLEADI === row.MAHALLEADI
                            return (
                                <tr
                                    key={i}
                                    className={isActive ? 'active' : ''}
                                    onClick={() => onRowClick({ properties: row })}
                                    style={{ cursor: 'pointer' }}
                                >
                                    {COLUMNS.map(col => (
                                        <td key={col.key}>
                                            {col.fmt ? col.fmt(row[col.key]) : (row[col.key] ?? '—')}
                                        </td>
                                    ))}
                                </tr>
                            )
                        })}
                    </tbody>
                </table>
            </div>
        </div>
    )
}
