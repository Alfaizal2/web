import React from 'react';

const Button = ({ children, onClick, variant = 'primary', style = {} }) => {
    const isPrimary = variant === 'primary';

    return (
        <button
            onClick={onClick}
            style={{
                padding: '0.75rem 1.5rem',
                fontSize: '1rem',
                fontWeight: '500',
                background: isPrimary ? 'var(--primary)' : 'white',
                border: isPrimary ? 'none' : '1px solid var(--border-light)',
                color: isPrimary ? 'white' : 'var(--text-main)',
                borderRadius: '8px',
                cursor: 'pointer',
                fontFamily: 'var(--font-main)',
                transition: 'all 0.2s ease',
                boxShadow: isPrimary ? 'var(--shadow-sm)' : 'none',
                display: 'inline-flex',
                alignItems: 'center',
                justifyContent: 'center',
                ...style
            }}
            onMouseOver={(e) => {
                if (isPrimary) {
                    e.currentTarget.style.background = 'var(--primary-hover)';
                } else {
                    e.currentTarget.style.background = '#f8fafc';
                    e.currentTarget.style.borderColor = '#cbd5e1';
                }
            }}
            onMouseOut={(e) => {
                if (isPrimary) {
                    e.currentTarget.style.background = 'var(--primary)';
                } else {
                    e.currentTarget.style.background = 'white';
                    e.currentTarget.style.borderColor = 'var(--border-light)';
                }
            }}
        >
            {children}
        </button>
    );
};

export default Button;
