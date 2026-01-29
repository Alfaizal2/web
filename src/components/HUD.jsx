import React, { useState, useEffect, useRef } from 'react';

const HUD = ({ isRecording, isLive, isScanning }) => {
    const [timer, setTimer] = useState(0);
    const [stats, setStats] = useState({ bitrate: 0, latency: 0 });
    const canvasRef = useRef(null);

    useEffect(() => {
        let interval;
        if (isLive) {
            interval = setInterval(() => {
                setTimer((t) => t + 1);
                setStats({
                    bitrate: (Math.random() * 2 + 3).toFixed(1),
                    latency: Math.floor(Math.random() * 20 + 30),
                });
            }, 1000);
        } else {
            setTimer(0);
        }
        return () => clearInterval(interval);
    }, [isLive]);

    // Simulated Motion Graph
    useEffect(() => {
        const canvas = canvasRef.current;
        if (!canvas || !isLive) return;

        const ctx = canvas.getContext('2d');
        let animationFrame;
        let offset = 0;

        const draw = () => {
            ctx.clearRect(0, 0, canvas.width, canvas.height);
            ctx.strokeStyle = '#00ff41';
            ctx.lineWidth = 2;
            ctx.beginPath();

            for (let x = 0; x < canvas.width; x++) {
                const y = (canvas.height / 2) + Math.sin((x + offset) * 0.1) * 10 * Math.random();
                if (x === 0) ctx.moveTo(x, y);
                else ctx.lineTo(x, y);
            }

            ctx.stroke();
            offset += 2;
            animationFrame = requestAnimationFrame(draw);
        };

        draw();
        return () => cancelAnimationFrame(animationFrame);
    }, [isLive]);

    const formatTime = (seconds) => {
        const hrs = Math.floor(seconds / 3600);
        const mins = Math.floor((seconds % 3600) / 60);
        const secs = seconds % 60;
        return `${hrs.toString().padStart(2, '0')}:${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
    };

    return (
        <div style={{
            position: 'absolute',
            top: 0,
            left: 0,
            width: '100%',
            height: '100%',
            pointerEvents: 'none',
            padding: '1.5rem',
            display: 'flex',
            flexDirection: 'column',
            justifyContent: 'space-between',
            color: '#00ff41',
            fontFamily: 'monospace',
            textShadow: '0 0 5px #00ff41',
            fontSize: '0.875rem',
            zIndex: 5
        }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                <div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '0.5rem' }}>
                        <div style={{
                            width: '8px', height: '8px', borderRadius: '50%',
                            background: '#ff4b2b',
                            animation: 'pulse 1s infinite',
                            boxShadow: '0 0 10px #ff4b2b'
                        }}></div>
                        <span style={{ fontWeight: 'bold', letterSpacing: '1px' }}>SOURCE STREAM: ACTIVE</span>
                    </div>
                    <div>SESSION_ID: <span style={{ color: '#fff' }}>SRC-NX-7431</span></div>
                    <div>DURATION: <span style={{ color: '#fff' }}>{formatTime(timer)}</span></div>
                    {isScanning && (
                        <div style={{ color: '#00ff41', marginTop: '0.5rem', animation: 'blink 1.5s infinite' }}>
              >> AI_EYE_SCANNING: TRUE
                        </div>
                    )}
                </div>

                <div style={{ textAlign: 'right' }}>
                    <div style={{ marginBottom: '0.5rem' }}>DECRYPTED_LINK: <span style={{ color: '#fff' }}>AES-256-P2P</span></div>
                    <div>ORIGIN: <span style={{ color: '#fff' }}>REMOTE_DEVICE</span></div>
                    <div>STATUS: <span style={{ color: '#fff' }}>ENCRYPTED</span></div>
                    {isScanning && <div style={{ color: '#fff', fontSize: '0.7rem' }}>TARGET_DETECTION_ENGINE: COCO-SSD-V3</div>}
                </div>
            </div>

            {isRecording && (
                <div style={{
                    position: 'absolute',
                    top: '50%',
                    left: '50%',
                    transform: 'translate(-50%, -50%)',
                    border: '2px solid #ff4b2b',
                    padding: '1rem 2rem',
                    borderRadius: '4px',
                    background: 'rgba(255, 75, 43, 0.1)',
                    backdropFilter: 'blur(2px)',
                    display: 'flex',
                    flexDirection: 'column',
                    alignItems: 'center',
                    gap: '0.5rem'
                }}>
                    <div style={{ fontWeight: 'bold', fontSize: '1.25rem', color: '#ff4b2b' }}>REC</div>
                    <div style={{ fontSize: '0.75rem', color: '#fff' }}>SAVING TO LOCAL CACHE...</div>
                </div>
            )}

            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end' }}>
                <div>
                    <div style={{ marginBottom: '0.25rem' }}>BITRATE: <span style={{ color: '#fff' }}>{stats.bitrate} Mbps</span></div>
                    <div style={{ marginBottom: '0.25rem' }}>LATENCY: <span style={{ color: '#fff' }}>{stats.latency} ms</span></div>
                    <div>PACKET_LOSS: <span style={{ color: '#fff' }}>0.00%</span></div>
                    <canvas ref={canvasRef} width="150" height="40" style={{ marginTop: '0.5rem', opacity: 0.8 }} />
                    <div style={{ fontSize: '0.6rem', color: '#00ff41', opacity: 0.6 }}>ACTIVITY_MONITOR_RAW_FEED</div>
                </div>

                <div style={{ textAlign: 'right' }}>
                    <div style={{ opacity: 0.6, fontSize: '0.75rem' }}>WHO AM I PROTOCOL V3.0.0</div>
                    <div style={{ opacity: 0.6, fontSize: '0.75rem' }}>AI_INTEGRATED_SURVEILLANCE_ACTIVE</div>
                </div>
            </div>

            <style>
                {`
          @keyframes pulse {
            0% { opacity: 1; }
            50% { opacity: 0.3; }
            100% { opacity: 1; }
          }
          @keyframes blink {
            0% { opacity: 1; }
            50% { opacity: 0.4; }
            100% { opacity: 1; }
          }
        `}
            </style>
        </div>
    );
};

export default HUD;
