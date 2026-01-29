import React from 'react';

const Card = ({ children, className = '', style = {} }) => {
    return (
        <div
            className={className}
            style={{
                background: 'var(--bg-card)',
                borderRadius: '12px',
                border: '1px solid var(--border-light)',
                boxShadow: 'var(--shadow-md)',
                padding: '2.5rem',
                ...style
            }}
        >
            {children}
        </div>
    );
};

export default Card;
