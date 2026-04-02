import { useState, useEffect, useCallback, useMemo } from 'react'
import MapView from './components/MapView'
import Leaderboard from './components/Leaderboard'
import MetricCards from './components/MetricCards'
import BarChart from './components/BarChart'
import RawData from './components/RawData'
import FeaturePanel from './components/FeaturePanel'
import './App.css'

const BASE = import.meta.env.BASE_URL

const METRIC_OPTIONS = [
    { value: 'FULL_AVG_HEIGHT',    label: 'Ort. Ağaç Yüksekliği (m)' },
    { value: 'FULL_TREES',         label: 'Toplam Ağaç Sayısı' },
    { value: 'FULL_TREES_PER_M2',  label: 'Ağaç / m²' },
    { value: 'FULL_HEIGHT_PER_M2', label: 'Yükseklik / m²' },
]

export default function App() {
    const [geojson,         setGeojson]     = useState(null)
    const [loading,         setLoading]     = useState(true)
    const [metric,          setMetric]      = useState(METRIC_OPTIONS[0].value)
    const [selectedFeature, setSelected]    = useState(null)
    const [activeTab,       setActiveTab]   = useState('ranking')
    const [flyTrigger,      setFlyTrigger]  = useState(0)
    const [basemap,         setBasemap]     = useState('dark')
    const [layers,          setLayers]      = useState({ boundaries: true })
    const [selNeigh,        setSelNeigh]    = useState('')

    useEffect(() => {
        fetch(`${BASE}data/esenler_dashboard_data.geojson`)
            .then(r => r.json())
            .then(data => {
                setGeojson(data)
                setLoading(false)
            })
            .catch(err => {
                console.error('Veri yüklenemedi:', err)
                setLoading(false)
            })
    }, [])

    // Mahalle listesi
    const neighborhoods = useMemo(() => {
        if (!geojson) return []
        return [...new Set(
            geojson.features.map(f => f.properties.MAHALLEADI).filter(Boolean)
        )].sort()
    }, [geojson])

    const metricLabel = METRIC_OPTIONS.find(m => m.value === metric)?.label

    // Sıralama hesapla
    const ranking = useMemo(() => {
        if (!geojson) return []
        return geojson.features
            .map(f => f.properties)
            .sort((a, b) => (b[metric] ?? 0) - (a[metric] ?? 0))
            .slice(0, 200)
    }, [geojson, metric])

    const handleSelect = useCallback((feature) => {
        if (!feature) { setSelected(null); return }
        let target = feature
        if (feature.properties && !feature.geometry && geojson) {
            target = geojson.features.find(f =>
                f.properties.MAHALLEADI === feature.properties.MAHALLEADI
            ) || feature
        }
        setSelected(target)
        setFlyTrigger(t => t + 1)
    }, [geojson])

    const toggleLayer = useCallback((key) => {
        setLayers(prev => ({ ...prev, [key]: !prev[key] }))
    }, [])

    return (
        <div className="app-container">
            <header className="header">
                <div className="header-brand">
                    <span className="header-icon">🌳</span>
                    <div>
                        <h1>Esenler Ağaç Örtüsü Analizi</h1>
                        <p>Meta AI 1m Canopy Height · Esenler İlçesi · 17 Mahalle</p>
                    </div>
                </div>
                <div className="filters">
                    <select
                        className="filter-select"
                        value={selNeigh}
                        onChange={e => {
                            const neigh = e.target.value
                            setSelNeigh(neigh)
                            if (neigh && geojson) {
                                const f = geojson.features.find(ft => ft.properties.MAHALLEADI === neigh)
                                if (f) handleSelect(f)
                            } else if (!neigh) {
                                setSelected(null)
                            }
                        }}
                    >
                        <option value="">Tüm Mahalleler</option>
                        {neighborhoods.map(n => <option key={n} value={n}>{n}</option>)}
                    </select>

                    <select
                        className="filter-select"
                        value={metric}
                        onChange={e => setMetric(e.target.value)}
                    >
                        {METRIC_OPTIONS.map(o => <option key={o.value} value={o.value}>{o.label}</option>)}
                    </select>
                </div>
            </header>

            <main className="main-body">
                <div className="left-panel">
                    <MetricCards ranking={ranking} metric={metric} />

                    <div className="tab-bar">
                        {[['ranking', 'Sıralama'], ['chart', 'Grafik'], ['rawdata', 'Ham Veri']].map(([key, label]) => (
                            <button
                                key={key}
                                className={`tab-btn ${activeTab === key ? 'active' : ''}`}
                                onClick={() => setActiveTab(key)}
                            >{label}</button>
                        ))}
                    </div>

                    {activeTab === 'ranking' && (
                        <Leaderboard
                            data={ranking} metric={metric} metricLabel={metricLabel}
                            onRowClick={handleSelect} selectedFeature={selectedFeature}
                        />
                    )}
                    {activeTab === 'chart' && (
                        <BarChart
                            data={ranking} metric={metric} metricLabel={metricLabel}
                            onRowClick={handleSelect} selectedFeature={selectedFeature}
                        />
                    )}
                    {activeTab === 'rawdata' && (
                        <RawData
                            geojson={geojson} onRowClick={handleSelect} selectedFeature={selectedFeature}
                        />
                    )}
                </div>

                <div className="map-panel">
                    {loading ? (
                        <div className="map-loading">
                            <div className="spinner" />
                            <p>Veri yükleniyor…</p>
                        </div>
                    ) : (
                        <>
                            <MapView
                                geojson={geojson}
                                metric={metric}
                                selectedFeature={selectedFeature}
                                onFeatureSelect={handleSelect}
                                layers={layers}
                                onLayerToggle={toggleLayer}
                                flyTrigger={flyTrigger}
                                basemap={basemap}
                                onBasemapChange={setBasemap}
                            />
                            {selectedFeature && (
                                <FeaturePanel
                                    feature={selectedFeature}
                                    onClose={() => { setSelected(null); setSelNeigh('') }}
                                />
                            )}
                        </>
                    )}
                </div>
            </main>
        </div>
    )
}
