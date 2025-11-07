import React from 'react';

interface AvatarProps {
    url: string | null | undefined;
    name: string;
    sizeClass?: string;
    textClass?: string;
}

const Avatar: React.FC<AvatarProps> = ({ url, name, sizeClass = 'h-10 w-10', textClass = 'text-base' }) => {
    const getInitials = (name: string) => {
        if (!name) return '?';
        const names = name.trim().split(' ');
        if (names.length > 1 && names[names.length - 1]) {
            return `${names[0][0]}${names[names.length - 1][0]}`.toUpperCase();
        }
        return name.substring(0, 2).toUpperCase();
    };

    return (
        <div className={`relative inline-flex items-center justify-center ${sizeClass} overflow-hidden bg-gray-600 rounded-full flex-shrink-0`}>
            {url ? (
                <img src={url} alt={name} className="w-full h-full object-cover" />
            ) : (
                <span className={`font-medium text-light ${textClass}`}>
                    {getInitials(name)}
                </span>
            )}
        </div>
    );
};

export default Avatar;
