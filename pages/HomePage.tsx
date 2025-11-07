import React, { useState, useEffect } from 'react';
import { supabase } from '../services/supabase';
import type { Match } from '../types';
import Spinner from '../components/Spinner';

const MatchCard: React.FC<{ match: Match }> = ({ match }) => {
    const team1Name = match.team1?.name || 'Team 1';
    const team2Name = match.team2?.name || 'Team 2';
    const matchTime = new Date(match.match_time).toLocaleString([], {
        dateStyle: 'medium',
        timeStyle: 'short',
    });

    return (
        <div className="bg-secondary rounded-lg shadow-lg p-6 hover:shadow-accent/20 transition-shadow duration-300">
            <div className="flex justify-between items-center mb-4">
                <span className="text-sm font-semibold text-accent">{match.pool?.name || 'Pool'}</span>
                <span className="text-sm text-medium">Court {match.court_number}</span>
            </div>
            <div className="flex items-center justify-around text-center">
                <div className="w-2/5">
                    <p className="font-bold text-lg truncate">{team1Name}</p>
                </div>
                <div className="w-1/5 text-medium font-black text-2xl">VS</div>
                <div className="w-2/5">
                    <p className="font-bold text-lg truncate">{team2Name}</p>
                </div>
            </div>
            <div className="text-center mt-4 text-medium text-sm">
                <p>{matchTime}</p>
            </div>
        </div>
    );
};

const HomePage: React.FC = () => {
    const [matches, setMatches] = useState<Match[]>([]);
    const [tournament, setTournament] = useState<{name: string, date: string} | null>(null);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        const fetchTournamentData = async () => {
            setLoading(true);
            // Get the latest tournament. Removed .single() to gracefully handle cases where no tournaments exist.
            const { data: tournamentsData, error: tournamentError } = await supabase
                .from('tournaments')
                .select('*')
                .order('date', { ascending: false })
                .limit(1);

            if (tournamentError) {
                // Log the actual error message for better debugging.
                console.error("Error fetching tournament:", tournamentError.message);
                setLoading(false);
                return;
            }

            const latestTournament = tournamentsData && tournamentsData.length > 0 ? tournamentsData[0] : null;

            if (latestTournament) {
                setTournament(latestTournament);
                
                // Fetch matches and all related data in a single, efficient query.
                const { data: matchesData, error: matchesError } = await supabase
                    .from('matches')
                    .select(`
                        *,
                        pool:pools!inner(*),
                        team1:teams!team1_id!inner(*, player1:profiles!player1_id(*), player2:profiles!player2_id(*)),
                        team2:teams!team2_id!inner(*, player1:profiles!player1_id(*), player2:profiles!player2_id(*))
                    `)
                    .eq('tournament_id', latestTournament.id);

                if (matchesError) {
                    console.error("Error fetching matches:", matchesError.message);
                }

                if (matchesData) {
                    setMatches(matchesData as Match[]);
                }
            }
            setLoading(false);
        };

        fetchTournamentData();
    }, []);

    if (loading) {
        return <div className="flex justify-center items-center h-64"><Spinner /></div>;
    }

    return (
        <div className="space-y-12">
            {tournament ? (
                <div>
                    <h1 className="text-4xl md:text-5xl font-extrabold text-center mb-4 text-transparent bg-clip-text bg-gradient-to-r from-accent to-light">
                        {tournament.name}
                    </h1>
                    <p className="text-center text-medium text-lg mb-10">
                        {new Date(tournament.date).toLocaleDateString([], { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })}
                    </p>

                    {matches.length > 0 ? (
                        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                            {matches.sort((a,b) => new Date(a.match_time).getTime() - new Date(b.match_time).getTime()).map(match => (
                                <MatchCard key={match.id} match={match} />
                            ))}
                        </div>
                    ) : (
                        <p className="text-center text-medium">No matches scheduled for this tournament yet.</p>
                    )}
                </div>
            ) : (
                <div className="text-center py-20">
                    <h2 className="text-3xl font-bold mb-4">No Upcoming Tournaments</h2>
                    <p className="text-medium">Check back later for updates!</p>
                </div>
            )}
        </div>
    );
};

export default HomePage;