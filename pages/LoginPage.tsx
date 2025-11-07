
import React, { useState } from 'react';
import { supabase } from '../services/supabase';
import Button from '../components/common/Button';
import Input from '../components/common/Input';
import Card from '../components/common/Card';

interface LoginPageProps {
    setPage: (page: 'home' | 'login' | 'admin') => void;
}

const LoginPage: React.FC<LoginPageProps> = ({ setPage }) => {
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState<string | null>(null);

    const handleLogin = async (e: React.FormEvent) => {
        e.preventDefault();
        setLoading(true);
        setError(null);

        const { error } = await supabase.auth.signInWithPassword({
            email,
            password,
        });

        if (error) {
            setError(error.message);
        } 
        // No need to setPage here. The onAuthStateChange listener
        // in AuthContext will trigger a re-render in App.tsx, which
        // will handle the page redirection automatically.
        setLoading(false);
    };

    return (
        <div className="flex justify-center items-center">
            <Card className="w-full max-w-md">
                <h2 className="text-3xl font-bold text-center mb-6">Player Login</h2>
                <form onSubmit={handleLogin} className="space-y-4">
                    <Input
                        type="email"
                        placeholder="Email (Username)"
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        required
                    />
                    <Input
                        type="password"
                        placeholder="Password"
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        required
                    />
                    <Button type="submit" disabled={loading} className="w-full">
                        {loading ? 'Logging in...' : 'Login'}
                    </Button>
                    {error && <p className="text-red-500 text-sm text-center mt-4">{error}</p>}
                </form>
            </Card>
        </div>
    );
};

export default LoginPage;