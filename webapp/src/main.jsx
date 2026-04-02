import { StrictMode, Component } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import App from './App.jsx'

class ErrorBoundary extends Component {
    constructor(props) {
        super(props)
        this.state = { error: null }
    }
    static getDerivedStateFromError(error) {
        return { error }
    }
    render() {
        if (this.state.error) {
            return (
                <div style={{ padding: '2rem', color: '#f87171', fontFamily: 'monospace', background: '#0b0f1a', height: '100vh' }}>
                    <h2 style={{ marginBottom: '1rem' }}>Uygulama Hatası</h2>
                    <pre style={{ whiteSpace: 'pre-wrap', fontSize: '0.85rem' }}>
                        {this.state.error?.message}
                        {'\n\n'}
                        {this.state.error?.stack}
                    </pre>
                </div>
            )
        }
        return this.props.children
    }
}

createRoot(document.getElementById('root')).render(
    <StrictMode>
        <ErrorBoundary>
            <App />
        </ErrorBoundary>
    </StrictMode>,
)
