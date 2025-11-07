
import React from 'react';

interface SelectProps extends React.SelectHTMLAttributes<HTMLSelectElement> {
    label?: string;
    children: React.ReactNode;
}

const Select: React.FC<SelectProps> = ({ label, id, children, ...props }) => {
    const selectId = id || props.name || 'select';
    return (
        <div className="w-full">
            {label && <label htmlFor={selectId} className="block text-sm font-medium text-medium mb-1">{label}</label>}
            <select
                id={selectId}
                className={`w-full bg-primary border border-gray-600 rounded-md px-3 py-2 text-light placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-accent focus:border-transparent transition ${props.className || ''}`}
                {...props}
            >
                {children}
            </select>
        </div>
    );
};

export default Select;
