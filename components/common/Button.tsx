
import React from 'react';

interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
    children: React.ReactNode;
}

const Button: React.FC<ButtonProps> = ({ children, className = '', ...props }) => {
    return (
        <button
            className={`bg-accent text-primary font-bold py-2 px-4 rounded-md transition-all duration-300 hover:bg-opacity-90 disabled:bg-gray-500 disabled:cursor-not-allowed focus:outline-none focus:ring-2 focus:ring-accent focus:ring-opacity-50 ${className}`}
            {...props}
        >
            {children}
        </button>
    );
};

export default Button;
