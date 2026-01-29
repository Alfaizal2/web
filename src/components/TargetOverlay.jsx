import React from 'react';

const TargetOverlay = ({ detections, videoWidth, videoHeight }) => {
    if (!detections || detections.length === 0) return null;

    return (
        <div style={{
            position: 'absolute',
            top: 0,
            left: 0,
            width: '100%',
            height: '100%',
            pointerEvents: 'none',
            zIndex: 4
        }}>
            <svg width="100%" height="100%" viewBox={`0 0 ${videoWidth} ${videoHeight}`} preserveAspectRatio="xMidYMid meet">
                {detections.map((item, index) => {
                    const [x, y, width, height] = item.bbox;
                    const label = item.class.toUpperCase();
                    const confidence = Math.round(item.score * 100);

                    return (
                        <g key={index}>
                            {/* Bounding Box */}
                            <rect
                                x={x}
                                y={y}
                                width={width}
                                height={height}
                                fill="none"
                                stroke="#00ff41"
                                strokeWidth="2"
                                strokeDasharray="10 5"
                                style={{ filter: 'drop-shadow(0 0 5px #00ff41)' }}
                            />

                            {/* Corner Accents */}
                            <path d={`M ${x} ${y + 20} L ${x} ${y} L ${x + 20} ${y}`} fill="none" stroke="#00ff41" strokeWidth="4" />
                            <path d={`M ${x + width - 20} ${y} L ${x + width} ${y} L ${x + width} ${y + 20}`} fill="none" stroke="#00ff41" strokeWidth="4" />
                            <path d={`M ${x} ${y + height - 20} L ${x} ${y + height} L ${x + 20} ${y + height}`} fill="none" stroke="#00ff41" strokeWidth="4" />
                            <path d={`M ${x + width - 20} ${y + height} L ${x + width} ${y + height} L ${x + width} ${y + height - 20}`} fill="none" stroke="#00ff41" strokeWidth="4" />

                            {/* Label Tag */}
                            <rect
                                x={x}
                                y={y - 25}
                                width={140}
                                height={20}
                                fill="rgba(0, 255, 65, 0.2)"
                                stroke="#00ff41"
                                strokeWidth="1"
                            />
                            <text
                                x={x + 5}
                                y={y - 10}
                                fill="#00ff41"
                                fontFamily="monospace"
                                fontSize="12"
                                fontWeight="bold"
                            >
                                [ TARGET: {label} | {confidence}% ]
                            </text>

                            {/* Crosshair Animation (Optional/Visual) */}
                            <circle cx={x + width / 2} cy={y + height / 2} r="5" fill="#ff4b2b" opacity="0.5">
                                <animate attributeName="r" values="3;7;3" dur="2s" repeatCount="indefinite" />
                            </circle>
                        </g>
                    );
                })}
            </svg>
        </div>
    );
};

export default TargetOverlay;
