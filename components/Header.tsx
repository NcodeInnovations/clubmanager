import React from 'react';
import { useAuth } from '../contexts/AuthContext';
import { supabase } from '../services/supabase';
import Avatar from './common/Avatar';

interface HeaderProps {
    clubName: string;
    setPage: (page: 'home' | 'login' | 'admin') => void;
}

const Header: React.FC<HeaderProps> = ({ clubName, setPage }) => {
    const { session, profile, loading } = useAuth();

    const handleLogout = async () => {
        await supabase.auth.signOut();
        setPage('home');
    };
    
    const ShuttlecockIcon = () => (
        <svg xmlns="http://www.w3.org/2000/svg" className="h-8 w-8 text-accent" viewBox="0 0 20 20" fill="currentColor">
          <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zM2 10a8 8 0 1116 0 8 8 0 01-16 0z" clipRule="evenodd" />
          <path d="M10.293 6.293a1 1 0 011.414 0l3 3a1 1 0 01-1.414 1.414L11 8.414V13a1 1 0 11-2 0V8.414L6.707 10.707a1 1 0 01-1.414-1.414l3-3a1 1 0 011-1.414z" clipRule="evenodd" />
          <path d="M10 2a1 1 0 011 1v1a1 1 0 11-2 0V3a1 1 0 011-1z" />
          <path d="M6 5a1 1 0 011-1h6a1 1 0 110 2H7a1 1 0 01-1-1z" />
        </svg>
    );

    return (
        <header className="bg-secondary shadow-md sticky top-0 z-50">
            <div className="container mx-auto px-4 py-3 flex justify-between items-center">
                <div 
                    className="flex items-center gap-3 cursor-pointer"
                    onClick={() => setPage('home')}
                >
                    <ShuttlecockIcon />
                    <h1 className="text-xl md:text-2xl font-bold text-light tracking-wider">{clubName}</h1>
                </div>

                <div className="flex items-center gap-4">
                    {!loading && (
                        <>
                            {session ? (
                                <>
                                    {profile?.role === 'admin' && (
                                        <button onClick={() => setPage('admin')} className="text-medium hover:text-accent transition-colors">Admin</button>
                                    )}
                                    <div className="flex items-center gap-3">
                                        <Avatar url={profile?.avatar_url} name={profile?.full_name || ''} sizeClass="h-8 w-8" textClass="text-sm" />
                                        <span className="text-medium hidden md:block">Hi, {profile?.full_name?.split(' ')[0] || 'Player'}</span>
                                    </div>
                                    <button onClick={handleLogout} className="bg-accent/20 text-accent px-4 py-2 rounded-md hover:bg-accent hover:text-primary transition-colors font-semibold">
                                        Logout
                                    </button>
                                </>
                            ) : (
                                <button onClick={() => setPage('login')} className="bg-accent text-primary px-4 py-2 rounded-md hover:bg-opacity-80 transition-colors font-semibold">
                                    Login
                                </button>
                            )}
                        </>
                    )}
                </div>
            </div>
        </header>
    );
};

export default Header;