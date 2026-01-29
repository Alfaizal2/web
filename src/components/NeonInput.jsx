import React from 'react';

const Input = ({ value, onChange, placeholder, style = {} }) => {
    return (
        <input
            type="text"
            value={value}
            onChange={onChange}
            placeholder={placeholder}
            style={{
                background: '#fff',
                border: '1px solid var(--border-light)',
                color: 'var(--text-main)',
                padding: '0.75rem 1rem',
                fontSize: '1rem',
                fontFamily: 'var(--font-main)',
                borderRadius: '8px',
                outline: 'none',
                width: '100%',
                transition: 'border-color 0.2s ease',
                ...style
            }}
            onFocus={(e) => {
                e.currentTarget.style.borderColor = 'var(--primary)';
                e.currentTarget.style.ring = '2px solid rgba(15, 23, 42, 0.1)';
            }}
            onBlur={(e) => {
                e.currentTarget.style.borderColor = 'var(--border-light)';
            }}
        />
    );
};

export default Input;
