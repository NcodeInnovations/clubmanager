
import React from 'react';

interface InputProps extends React.InputHTMLAttributes<HTMLInputElement> {
    label?: string;
}

const Input: React.FC<InputProps> = ({ label, id, ...props }) => {
    const inputId = id || props.name || 'input';
    return (
        <div className="w-full">
            {label && <label htmlFor={inputId} className="block text-sm font-medium text-medium mb-1">{label}</label>}
            <input
                id={inputId}
                className={`w-full bg-primary border border-gray-600 rounded-md px-3 py-2 text-light placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-accent focus:border-transparent transition ${props.className || ''}`}
                {...props}
            />
        </div>
    );
};

export default Input;
