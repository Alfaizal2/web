import { useState, useEffect, useRef } from 'react'
import Peer from 'peerjs'
import Button from './components/Button'
import Card from './components/Card'
import Input from './components/Input'

// Unique ID Generator: NODE-XXXX-YYYY
const generateBrandedId = () => {
  const segment = () => Math.random().toString(36).substring(2, 6).toUpperCase();
  return `NODE-${segment()}-${segment()}`;
}

function App() {
  const [mode, setMode] = useState('landing') // landing, host, mirror
  const [remoteId, setRemoteId] = useState('')
  const [myId, setMyId] = useState(null)
  const [status, setStatus] = useState('')
  const [remoteStream, setRemoteStream] = useState(null)
  const [isFullscreen, setIsFullscreen] = useState(false)
  const [isRecording, setIsRecording] = useState(false)
  const [deviceHistory, setDeviceHistory] = useState([])
  const [trustedNodes, setTrustedNodes] = useState([]) // Nodes that can auto-monitor

  const peerRef = useRef(null)
  const videoRef = useRef(null)
  const containerRef = useRef(null)
  const mediaRecorderRef = useRef(null)
  const recordedChunksRef = useRef([])

  const [deferredPrompt, setDeferredPrompt] = useState(null)

  // Initialize App: Device ID & History
  useEffect(() => {
    // 1. Permanent ID
    let persistentId = localStorage.getItem('DEVICE_MONITOR_ID');
    if (!persistentId) {
      persistentId = generateBrandedId();
      localStorage.setItem('DEVICE_MONITOR_ID', persistentId);
    }
    setMyId(persistentId);

    // 2. Connection History & Trusted Nodes
    const history = JSON.parse(localStorage.getItem('MONITOR_HISTORY') || '[]');
    const trusted = JSON.parse(localStorage.getItem('TRUSTED_NODES') || '[]');
    setDeviceHistory(history);
    setTrustedNodes(trusted);

    // 3. Auto-Trigger from Params or Last Session
    const params = new URLSearchParams(window.location.search);
    const autoTarget = params.get('target');
    const lastTarget = localStorage.getItem('LAST_TARGET_ID');
    const lastMode = localStorage.getItem('LAST_MODE');

    if (autoTarget) {
      setRemoteId(autoTarget);
      setTimeout(() => connectToHost(autoTarget), 500);
    } else if (lastMode === 'host') {
      setTimeout(() => initializeHost(), 500);
    } else if (lastMode === 'mirror' && lastTarget) {
      setRemoteId(lastTarget);
      setTimeout(() => connectToHost(lastTarget), 500);
    }

    // 4. APK/PWA Install Listener
    const handleBeforeInstallPrompt = (e) => {
      e.preventDefault();
      setDeferredPrompt(e);
    };
    window.addEventListener('beforeinstallprompt', handleBeforeInstallPrompt);
    return () => window.removeEventListener('beforeinstallprompt', handleBeforeInstallPrompt);
  }, []);

  const installApp = async () => {
    if (!deferredPrompt) return;
    deferredPrompt.prompt();
    const { outcome } = await deferredPrompt.userChoice;
    if (outcome === 'accepted') setDeferredPrompt(null);
  };

  // Clean up
  useEffect(() => {
    return () => {
      if (peerRef.current) peerRef.current.destroy()
    }
  }, [])

  // Attach stream
  useEffect(() => {
    if (remoteStream && videoRef.current) {
      videoRef.current.srcObject = remoteStream
      videoRef.current.play().catch(console.error)
    }
  }, [remoteStream, mode])

  const toggleFullscreen = () => {
    if (!containerRef.current) return
    if (!document.fullscreenElement) containerRef.current.requestFullscreen().catch(console.error)
    else document.exitFullscreen()
  }

  const toggleRecording = () => { if (isRecording) stopRecording(); else startRecording(); }

  const startRecording = () => {
    if (!remoteStream) return
    recordedChunksRef.current = []
    try {
      const recorder = new MediaRecorder(remoteStream, { mimeType: 'video/webm' })
      mediaRecorderRef.current = recorder
      recorder.ondataavailable = (e) => { if (e.data.size > 0) recordedChunksRef.current.push(e.data) }
      recorder.onstop = () => {
        const blob = new Blob(recordedChunksRef.current, { type: 'video/webm' })
        const a = document.createElement('a')
        a.href = URL.createObjectURL(blob);
        a.download = `recording-${new Date().getTime()}.webm`
        a.click()
      }
      recorder.start(); setIsRecording(true)
    } catch (err) { alert('Recording failed.') }
  }

  const stopRecording = () => {
    if (mediaRecorderRef.current && isRecording) { mediaRecorderRef.current.stop(); setIsRecording(false) }
  }

  const addToHistory = (id) => {
    const updated = [id, ...deviceHistory.filter(h => h !== id)].slice(0, 10);
    setDeviceHistory(updated);
    localStorage.setItem('MONITOR_HISTORY', JSON.stringify(updated));
    localStorage.setItem('LAST_TARGET_ID', id);
    localStorage.setItem('LAST_MODE', 'mirror');
  }

  const toggleTrust = (id) => {
    const updated = trustedNodes.includes(id)
      ? trustedNodes.filter(t => t !== id)
      : [...trustedNodes, id];
    setTrustedNodes(updated);
    localStorage.setItem('TRUSTED_NODES', JSON.stringify(updated));
  }

  const initializeHost = () => {
    setMode('host')
    setStatus('Broadcaster Active')
    localStorage.setItem('LAST_MODE', 'host');

    if (peerRef.current) peerRef.current.destroy()
    const peer = new Peer(myId)
    peerRef.current = peer

    peer.on('connection', (conn) => {
      setStatus(`Connected to: ${conn.peer}`)
      // Auto-Trust logic: If they connect, we remember them
      if (!trustedNodes.includes(conn.peer)) {
        setTrustedNodes(prev => {
          const next = [...prev, conn.peer];
          localStorage.setItem('TRUSTED_NODES', JSON.stringify(next));
          return next;
        });
      }

      conn.on('data', (data) => {
        if (data === 'REQUEST_STREAM') {
          startBroadcasting(peer, conn.peer);
        }
      })
    })

    peer.on('call', (call) => {
      if (trustedNodes.includes(call.peer)) {
        startBroadcasting(peer, call.peer);
      }
    });
  }

  const startBroadcasting = (peer, targetId) => {
    setStatus('System: Remote monitoring initiated...')
    navigator.mediaDevices.getDisplayMedia({ video: true, audio: true })
      .then((stream) => {
        setStatus('Status: Streaming Feed')
        peer.call(targetId, stream)
      }).catch(() => setStatus('Error: Permission Denied.'))
  }

  const connectToHost = (targetId) => {
    const id = targetId || remoteId;
    if (!id) return;
    setMode('mirror')
    setStatus('Synchronizing...')

    if (peerRef.current) peerRef.current.destroy()
    const peer = new Peer()
    peerRef.current = peer
    peer.on('open', () => {
      const conn = peer.connect(id)
      conn.on('open', () => {
        setStatus('Feed Requested');
        conn.send('REQUEST_STREAM');
        addToHistory(id);
      })
    })
    peer.on('call', (call) => {
      call.answer()
      call.on('stream', (stream) => setRemoteStream(stream))
    })
  }

  const resetApp = () => {
    if (isRecording) stopRecording()
    if (peerRef.current) peerRef.current.destroy()
    localStorage.removeItem('LAST_MODE');
    localStorage.removeItem('LAST_TARGET_ID');
    setRemoteId(''); setStatus(''); setRemoteStream(null); setMode('landing');
  }

  return (
    <div className="app-container">
      <header style={{ position: 'fixed', top: 0, left: 0, padding: '1.5rem', width: '100%', zIndex: 10, background: 'rgba(255,255,255,0.9)', backdropFilter: 'blur(10px)', borderBottom: '1px solid var(--border-light)' }}>
        <div className="container" style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
          <h3 style={{ fontWeight: 800, color: 'var(--primary)', fontSize: '0.9rem', letterSpacing: '1px' }}>PERPETUAL MONITOR</h3>
          <div style={{ fontFamily: 'monospace', color: 'var(--accent)', fontSize: '0.75rem', fontWeight: 700 }}>{myId}</div>
        </div>
      </header>

      <main className="container" style={{ minHeight: '100vh', display: 'flex', flexDirection: 'column', justifyContent: 'center', alignItems: 'center', paddingTop: '100px' }}>
        {mode === 'landing' && (
          <div style={{ width: '100%', maxWidth: '900px', display: 'grid', gridTemplateColumns: deviceHistory.length > 0 ? '1fr 320px' : '1fr', gap: '2rem' }}>
            <Card style={{ textAlign: 'center', padding: '3rem 2rem' }}>
              <h1 style={{ marginBottom: '1rem' }}>Remote Surveillance</h1>
              <p className="text-muted" style={{ marginBottom: '3rem', fontSize: '1.1rem' }}>Simplified, persistent monitoring with one-click recording.</p>
              <div style={{ display: 'flex', gap: '1rem', flexDirection: 'column' }}>
                <Button variant="primary" onClick={initializeHost} style={{ padding: '1.25rem' }}>Open Device for Monitoring</Button>
                <div style={{ display: 'flex', gap: '1rem' }}>
                  <Input value={remoteId} onChange={(e) => setRemoteId(e.target.value.toUpperCase())} placeholder="Remote Node ID..." style={{ flex: 1 }} />
                  <Button variant="secondary" onClick={() => connectToHost()}>Monitor Device</Button>
                </div>
                {deferredPrompt && (
                  <Button variant="secondary" onClick={installApp} style={{ marginTop: '1rem', background: '#000', color: '#fff', border: '1px solid #333' }}>
                    📥 Install Monitor App (APK Style)
                  </Button>
                )}
              </div>
            </Card>

            {deviceHistory.length > 0 && (
              <Card style={{ padding: '2rem' }}>
                <h4 style={{ fontSize: '0.75rem', textTransform: 'uppercase', letterSpacing: '2px', marginBottom: '1.5rem', opacity: 0.6 }}>Known Devices</h4>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
                  {deviceHistory.map(id => (
                    <div key={id} style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                      <div onClick={() => connectToHost(id)} style={{ flex: 1, padding: '1rem', background: '#f8fafc', border: '1px solid var(--border-light)', borderRadius: '8px', cursor: 'pointer', fontFamily: 'monospace', fontSize: '0.8rem', fontWeight: 600 }}>{id}</div>
                      <button onClick={() => toggleTrust(id)} style={{ border: 'none', background: 'none', fontSize: '1.2rem', cursor: 'pointer', opacity: trustedNodes.includes(id) ? 1 : 0.2 }} title="Trust for Auto-Accept">⭐</button>
                    </div>
                  ))}
                </div>
              </Card>
            )}
          </div>
        )}

        {mode === 'host' && (
          <Card style={{ textAlign: 'center', maxWidth: '500px', width: '100%', padding: '3rem' }}>
            <h2 style={{ marginBottom: '2rem' }}>Active Source</h2>
            <div style={{ padding: '2rem', background: 'var(--bg-body)', borderRadius: '16px', border: '1px solid var(--accent)', marginBottom: '2rem' }}>
              <p style={{ fontSize: '0.7rem', textTransform: 'uppercase', marginBottom: '0.75rem', color: 'var(--accent)', fontWeight: 800 }}>Broadcast Identity</p>
              <strong style={{ fontSize: '1.75rem', fontFamily: 'monospace' }}>{myId}</strong>
            </div>
            <p style={{ fontSize: '1rem', fontWeight: 500 }}>{status}</p>
            <div style={{ marginTop: '3rem' }}>
              <Button variant="secondary" onClick={resetApp} style={{ width: '100%' }}>Disconnect System</Button>
            </div>
          </Card>
        )}

        {mode === 'mirror' && (
          <div ref={containerRef} style={{ width: '100vw', height: '100vh', position: 'fixed', top: 0, left: 0, background: '#000', zIndex: 100 }}>
            {remoteStream ? (
              <div style={{ width: '100%', height: '100%', position: 'relative' }}>
                <video ref={videoRef} style={{ width: '100%', height: '100%', objectFit: 'contain' }} autoPlay playsInline muted />

                {/* Control Overlay */}
                <div style={{ position: 'absolute', bottom: '2rem', left: '50%', transform: 'translateX(-50%)', display: 'flex', gap: '1rem', padding: '1rem 2rem', background: 'rgba(0,0,0,0.8)', borderRadius: '50px', backdropFilter: 'blur(10px)', border: '1px solid rgba(255,255,255,0.1)' }}>
                  <Button variant="primary" onClick={toggleRecording} style={{ background: isRecording ? '#ef4444' : 'var(--accent)', borderRadius: '50px', minWidth: '150px' }}>
                    {isRecording ? '● STOP RECORDING' : 'REC START'}
                  </Button>
                  <Button variant="secondary" onClick={toggleFullscreen} style={{ borderRadius: '50px' }}>{isFullscreen ? 'EXIT FULL' : 'FULLSCREEN'}</Button>
                  <Button variant="secondary" onClick={resetApp} style={{ borderRadius: '50px', background: 'rgba(239, 68, 68, 0.2)', color: '#ef4444' }}>EXIT</Button>
                </div>

                {isRecording && (
                  <div style={{ position: 'absolute', top: '2rem', right: '2rem', display: 'flex', alignItems: 'center', gap: '0.75rem', color: '#ef4444', fontWeight: 900, fontSize: '0.8rem' }}>
                    <div style={{ width: '10px', height: '10px', borderRadius: '50%', background: '#ef4444', animation: 'pulse 1s infinite' }}></div>
                    RECORDING ACTIVE
                  </div>
                )}
              </div>
            ) : (
              <div style={{ width: '100%', height: '100%', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', color: 'white' }}>
                <div style={{ fontSize: '1.5rem', marginBottom: '1rem', letterSpacing: '4px' }}>CONNECTING FEED...</div>
                <div style={{ opacity: 0.5, fontFamily: 'monospace' }}>{status}</div>
              </div>
            )}
          </div>
        )}
      </main>

      <style>{`
        @keyframes pulse { 0% { opacity: 1; } 50% { opacity: 0.3; } 100% { opacity: 1; } }
      `}</style>
    </div>
  )
}

export default App
