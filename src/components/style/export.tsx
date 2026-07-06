// Placeholder для стилей
import './styles.css';
import React from 'react';

interface LabelProps {
  children?: React.ReactNode;
  style?: React.CSSProperties;
}

interface InputProps {
  value?: string | number;
  onChange?: (event: React.ChangeEvent<HTMLInputElement>) => void;
  onValid?: (valid: boolean) => void;
  min?: number;
  max?: number;
  style?: React.CSSProperties;
}

interface SelectProps {
  value?: string | number;
  onChange?: (event: React.ChangeEvent<HTMLSelectElement>) => void;
  children?: React.ReactNode;
  style?: React.CSSProperties;
}

interface ButtonProps {
  onClick?: (event: React.MouseEvent<HTMLButtonElement>) => void;
  size?: 'small' | 'medium' | 'large';
  children?: React.ReactNode;
  style?: React.CSSProperties;
}

export const FormLabel: React.FC<LabelProps> = ({ children, style }) => (
  <label style={{ fontWeight: 500, fontSize: '12px', ...style }}>{children}</label>
);

export const FormColorInput: React.FC<InputProps> = ({ value, onChange, style }) => (
  <input type="color" value={value} onChange={onChange} style={{ width: '100%', ...style }} />
);

export const FormSelect: React.FC<SelectProps> = ({ value, onChange, children, style }) => (
  <select value={value} onChange={onChange} style={{ width: '100%', ...style }}>
    {children}
  </select>
);

export const FormNumberInput: React.FC<InputProps> = ({ value, onChange, min, max, style }) => (
  <input
    type="number"
    value={value}
    onChange={onChange}
    min={min}
    max={max}
    style={{ width: '100%', ...style }}
  />
);

export const FormTextInput: React.FC<InputProps> = ({ value, onChange, style }) => (
  <input type="text" value={value} onChange={onChange} style={{ width: '100%', ...style }} />
);

export const Button: React.FC<ButtonProps> = ({ onClick, size, children, style }) => (
  <button onClick={onClick} style={{ fontSize: size === 'small' ? '11px' : '14px', ...style }}>
    {children}
  </button>
);

export default { FormLabel, FormColorInput, FormSelect, FormNumberInput, FormTextInput, Button };
