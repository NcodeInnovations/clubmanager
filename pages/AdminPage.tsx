import React, { useState, useEffect, useCallback } from 'react';
import { supabase } from '../services/supabase';
import type { Player, Team, Tournament, Pool } from '../types';
import Button from '../components/common/Button';
import Input from '../components/common/Input';
import Select from '../components/common/Select';
import Card from '../components/common/Card';
import Spinner from '../components/Spinner';
import Modal from '../components/common/Modal';
import Avatar from '../components/common/Avatar';

// Helper Icon components
const EditIcon = () => (
    <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" viewBox="0 0 20 20" fill="currentColor">
        <path d="M17.414 2.586a2 2 0 00-2.828 0L7 10.172V13h2.828l7.586-7.586a2 2 0 000-2.828z" />
        <path fillRule="evenodd" d="M2 6a2 2 0 012-2h4a1 1 0 010 2H4v10h10v-4a1 1 0 112 0v4a2 2 0 01-2 2H4a2 2 0 01-2-2V6z" clipRule="evenodd" />
    </svg>
);

const DeleteIcon = () => (
    <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" viewBox="0 0 20 20" fill="currentColor">
        <path fillRule="evenodd" d="M9 2a1 1 0 00-.894.553L7.382 4H4a1 1 0 000 2v10a2 2 0 002 2h8a2 2 0 002-2V6a1 1 0 100-2h-3.382l-.724-1.447A1 1 0 0011 2H9zM7 8a1 1 0 012 0v6a1 1 0 11-2 0V8zm4 0a1 1 0 012 0v6a1 1 0 11-2 0V8z" clipRule="evenodd" />
    </svg>
);


const AdminPage: React.FC = () => {
    const [activeTab, setActiveTab] = useState('club');
    const [loading, setLoading] = useState(false);
    const [isUpdatingClub, setIsUpdatingClub] = useState(false);
    const [clubName, setClubName] = useState('');

    const [players, setPlayers] = useState<Player[]>([]);
    const [teams, setTeams] = useState<Team[]>([]);
    const [tournaments, setTournaments] = useState<Tournament[]>([]);
    const [pools, setPools] = useState<Pool[]>([]);
    
    // Form states
    const [newPlayer, setNewPlayer] = useState({ fullName: '', email: '', password: '' });
    const [newPlayerAvatarFile, setNewPlayerAvatarFile] = useState<File | null>(null);
    const [newPlayerAvatarPreview, setNewPlayerAvatarPreview] = useState<string | null>(null);
    const [isCreatingPlayer, setIsCreatingPlayer] = useState(false);
    const [playerFormMessage, setPlayerFormMessage] = useState<{type: 'success' | 'error' | '', text: string}>({ type: '', text: '' });
    const [newTeam, setNewTeam] = useState({ name: '', player1: '', player2: '' });
    const [newTournament, setNewTournament] = useState({ name: '', date: ''});
    const [newPool, setNewPool] = useState({ name: '', tournamentId: ''});
    
    const [selectedTournament, setSelectedTournament] = useState<Tournament | null>(null);

    // Pool team management state
    const [isPoolModalOpen, setIsPoolModalOpen] = useState(false);
    const [selectedPool, setSelectedPool] = useState<Pool | null>(null);
    const [teamsInPool, setTeamsInPool] = useState<string[]>([]);
    const [teamsToAdd, setTeamsToAdd] = useState<string[]>([]);
    const [isPoolModalLoading, setIsPoolModalLoading] = useState(false);

    // Edit Modals State
    const [isEditModalOpen, setIsEditModalOpen] = useState(false);
    const [editingItem, setEditingItem] = useState<any>(null);
    const [editingItemAvatarFile, setEditingItemAvatarFile] = useState<File | null>(null);
    const [editingItemAvatarPreview, setEditingItemAvatarPreview] = useState<string | null>(null);
    const [modalType, setModalType] = useState<'player' | 'team' | 'tournament' | 'pool' | null>(null);


    const fetchData = useCallback(async () => {
        setLoading(true);
        try {
            const [clubRes, playersRes, teamsRes, tournamentsRes] = await Promise.all([
                supabase.from('clubs').select('*').limit(1).single(),
                supabase.from('profiles').select('*').eq('role', 'player'),
                supabase.from('teams').select('*, player1:profiles!player1_id(id, full_name, username), player2:profiles!player2_id(id, full_name, username)'),
                supabase.from('tournaments').select('*').order('date', { ascending: false })
            ]);

            if (clubRes.data) setClubName(clubRes.data.name);
            if (playersRes.data) setPlayers(playersRes.data);
            if (teamsRes.data) setTeams(teamsRes.data as any);
            if (tournamentsRes.data) setTournaments(tournamentsRes.data);

            if (selectedTournament) {
                 const { data: poolsData } = await supabase.from('pools').select('*').eq('tournament_id', selectedTournament.id);
                 setPools(poolsData || []);
            } else {
                setPools([]);
            }
        } catch (error) {
            console.error("An unexpected error occurred while fetching admin data:", error);
        } finally {
            setLoading(false);
        }
    }, [selectedTournament]);

    useEffect(() => {
        fetchData();
    }, [fetchData]);

    const fetchTeamsInPool = useCallback(async () => {
        if (!selectedPool) return;
        setIsPoolModalLoading(true);
        const { data } = await supabase.from('pool_teams').select('team_id').eq('pool_id', selectedPool.id);
        if (data) setTeamsInPool(data.map(item => item.team_id));
        setIsPoolModalLoading(false);
    }, [selectedPool]);

    useEffect(() => {
        if (isPoolModalOpen) fetchTeamsInPool();
    }, [isPoolModalOpen, fetchTeamsInPool]);
    
    // --- Generic Modal Handlers ---
    const openEditModal = (item: any, type: 'player' | 'team' | 'tournament' | 'pool') => {
        setEditingItem(item);
        setModalType(type);
        setIsEditModalOpen(true);
        setEditingItemAvatarFile(null);
        setEditingItemAvatarPreview(null);
    };

    const closeEditModal = () => {
        setIsEditModalOpen(false);
        setEditingItem(null);
        setModalType(null);
    };

    // --- Update Handlers ---
    const handleUpdateClubName = async () => {
        setIsUpdatingClub(true);
        const { data: clubInfo } = await supabase.from('clubs').select('id').limit(1).single();
        if (clubInfo) {
            const { error } = await supabase.from('clubs').update({ name: clubName }).eq('id', clubInfo.id);
            if (error) alert(`Error updating club name: ${error.message}`);
            else alert('Club name updated successfully!');
        }
        setIsUpdatingClub(false);
    };

    const handleUpdateSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!editingItem || !modalType) return;
        let error;
        switch(modalType) {
            case 'player': {
                let updateData: { full_name: string; avatar_url?: string } = {
                    full_name: editingItem.full_name,
                };
    
                if (editingItemAvatarFile) {
                    // List and remove all existing files in the user's folder to prevent orphans.
                    const { data: files, error: listError } = await supabase.storage.from('avatars').list(editingItem.id);
                    if (listError) console.error('Error listing old avatars:', listError.message);
    
                    if (files && files.length > 0) {
                        const pathsToRemove = files.map(file => `${editingItem.id}/${file.name}`);
                        const { error: removeError } = await supabase.storage.from('avatars').remove(pathsToRemove);
                        if (removeError) console.error('Error removing old avatars:', removeError.message);
                    }
    
                    // Upload the new file with a timestamp for uniqueness.
                    const fileExt = editingItemAvatarFile.name.split('.').pop();
                    const filePath = `${editingItem.id}/${Date.now()}.${fileExt}`;
                     
                    const { error: uploadError } = await supabase.storage
                        .from('avatars')
                        .upload(filePath, editingItemAvatarFile);
                    
                    if (uploadError) {
                        alert(`Error uploading new avatar: ${uploadError.message}`);
                        return;
                    }
    
                    const { data: urlData } = supabase.storage.from('avatars').getPublicUrl(filePath);
                    updateData.avatar_url = urlData.publicUrl;
                }
    
                ({ error } = await supabase.from('profiles').update(updateData).eq('id', editingItem.id));
                break;
            }
            case 'team':
                 ({ error } = await supabase.from('teams').update({ name: editingItem.name, player1_id: editingItem.player1_id, player2_id: editingItem.player2_id }).eq('id', editingItem.id));
                break;
            case 'tournament':
                 ({ error } = await supabase.from('tournaments').update({ name: editingItem.name, date: editingItem.date }).eq('id', editingItem.id));
                break;
            case 'pool':
                 ({ error } = await supabase.from('pools').update({ name: editingItem.name }).eq('id', editingItem.id));
                break;
        }
        if (error) alert(`Error updating: ${error.message}`);
        else {
            closeEditModal();
            fetchData();
        }
    };

    // --- Delete Handlers ---
    const handleDeletePlayer = async (player: Player) => {
        if (window.confirm(`Are you sure you want to delete ${player.full_name}? This action cannot be undone and will remove them from any teams.`)) {
            const { data: teamsWithPlayer } = await supabase.from('teams').select('id').or(`player1_id.eq.${player.id},player2_id.eq.${player.id}`).limit(1);
            if(teamsWithPlayer && teamsWithPlayer.length > 0) {
                alert('This player is part of a team. Please delete the team first or re-assign players.');
                return;
            }
    
            if (player.avatar_url) {
                // List and remove all files in the player's avatar folder.
                const { data: files, error: listError } = await supabase.storage.from('avatars').list(player.id);
                if (listError) console.error('Error listing player avatars for deletion:', listError.message);
                
                if (files && files.length > 0) {
                    const pathsToRemove = files.map(file => `${player.id}/${file.name}`);
                    const { error: storageError } = await supabase.storage.from('avatars').remove(pathsToRemove);
                    if (storageError) console.error('Error deleting avatars from storage:', storageError.message);
                }
            }
    
            const { error: profileError } = await supabase.from('profiles').delete().eq('id', player.id);
            if (profileError) {
                alert(`Error deleting player profile: ${profileError.message}`);
            } else {
                alert('Player deleted. Note: The user authentication record still exists and must be manually removed from the Supabase dashboard if needed.');
                fetchData();
            }
        }
    };

    const handleDeleteTeam = async (teamId: string) => {
        if (window.confirm('Are you sure you want to delete this team? This will remove them from all pools and matches.')) {
            const { error: poolTeamsError } = await supabase.from('pool_teams').delete().eq('team_id', teamId);
            if (poolTeamsError) {
                alert(`Error removing team from pools: ${poolTeamsError.message}`);
                return;
            }

            const { error: matchesError } = await supabase.from('matches').delete().or(`team1_id.eq.${teamId},team2_id.eq.${teamId},winner_id.eq.${teamId}`);
            if (matchesError) {
                alert(`Error removing team from matches: ${matchesError.message}`);
                return;
            }
            
            const { error: teamDeleteError } = await supabase.from('teams').delete().eq('id', teamId);
            if (teamDeleteError) {
                alert(`Error deleting team: ${teamDeleteError.message}`);
            } else {
                fetchData();
            }
        }
    };

    const handleDeleteTournament = async (tournamentId: string) => {
        if(window.confirm('Are you sure you want to delete this tournament? This will delete ALL associated pools, team assignments, and matches. This is irreversible.')) {
            const { data: poolsToDelete } = await supabase.from('pools').select('id').eq('tournament_id', tournamentId);
            if (poolsToDelete && poolsToDelete.length > 0) {
                const poolIds = poolsToDelete.map(p => p.id);
                await supabase.from('pool_teams').delete().in('pool_id', poolIds);
            }
            await supabase.from('matches').delete().eq('tournament_id', tournamentId);
            await supabase.from('pools').delete().eq('tournament_id', tournamentId);
            const { error } = await supabase.from('tournaments').delete().eq('id', tournamentId);
            
            if(error) alert(`Error deleting tournament: ${error.message}`);
            else {
                if(selectedTournament?.id === tournamentId) setSelectedTournament(null);
                fetchData();
            }
        }
    };

    const handleDeletePool = async (poolId: string) => {
        if(window.confirm('Are you sure you want to delete this pool? This will remove all teams from it and delete any associated matches.')) {
            const { error: poolTeamsError } = await supabase.from('pool_teams').delete().eq('pool_id', poolId);
            if (poolTeamsError) {
                alert(`Error removing teams from pool: ${poolTeamsError.message}`);
                return;
            }

            const { error: matchesError } = await supabase.from('matches').delete().eq('pool_id', poolId);
            if (matchesError) {
                alert(`Error deleting matches in pool: ${matchesError.message}`);
                return;
            }

            const { error: poolDeleteError } = await supabase.from('pools').delete().eq('id', poolId);
            if(poolDeleteError) {
                alert(`Error deleting pool: ${poolDeleteError.message}`);
            } else {
                fetchData();
            }
        }
    };


    // --- Create Handlers ---
    const handleCreatePlayer = async (e: React.FormEvent) => {
        e.preventDefault();
        setIsCreatingPlayer(true);
        setPlayerFormMessage({ type: '', text: '' });
    
        // 1. Save the admin's current session
        const { data: { session: adminSession } } = await supabase.auth.getSession();
        if (!adminSession) {
            setPlayerFormMessage({ type: 'error', text: 'Authentication error. Please log in again.' });
            setIsCreatingPlayer(false);
            return;
        }
    
        let sessionChanged = false;
    
        try {
            if (newPlayer.password.length < 6) {
                throw new Error('Password must be at least 6 characters long.');
            }
    
            // 2. Sign up the new user. This may temporarily change the auth state if email confirmation is disabled.
            const { data: signUpData, error: signUpError } = await supabase.auth.signUp({
                email: newPlayer.email,
                password: newPlayer.password,
                options: {
                    data: {
                        full_name: newPlayer.fullName,
                        username: newPlayer.email,
                        role: 'player',
                    }
                },
            });
    
            if (signUpError) {
                throw signUpError;
            }
    
            if (!signUpData.user) {
                throw new Error("Could not create user account. Please try again.");
            }
    
            // If signUpData contains a session, it means auto-login happened and the admin's session was replaced.
            if (signUpData.session) {
                sessionChanged = true;
            }
    
            // 3. Handle avatar upload if a file was selected
            if (newPlayerAvatarFile) {
                const fileExt = newPlayerAvatarFile.name.split('.').pop();
                const filePath = `${signUpData.user.id}/${Date.now()}.${fileExt}`;
                const { error: uploadError } = await supabase.storage
                    .from('avatars')
                    .upload(filePath, newPlayerAvatarFile);
    
                if (uploadError) {
                    throw new Error(`Player account created, but avatar upload failed: ${uploadError.message}`);
                }
                
                const { data: urlData } = supabase.storage.from('avatars').getPublicUrl(filePath);
                const avatar_url = urlData.publicUrl;
                
                // Update the newly created profile with the avatar URL
                const { error: profileUpdateError } = await supabase.from('profiles').update({ avatar_url }).eq('id', signUpData.user.id);
                if (profileUpdateError) {
                    throw new Error(`Player created, avatar uploaded, but saving URL failed: ${profileUpdateError.message}`);
                }
            }
    
            setPlayerFormMessage({ type: 'success', text: 'Player created successfully!' });
            setNewPlayer({ fullName: '', email: '', password: '' });
            setNewPlayerAvatarFile(null);
            setNewPlayerAvatarPreview(null);
    
        } catch (error: any) {
            setPlayerFormMessage({ type: 'error', text: `Error: ${error.message}` });
        } finally {
            // 4. Restore the admin's session only if it was changed
            if (sessionChanged) {
                const { error: sessionError } = await supabase.auth.setSession({
                    access_token: adminSession.access_token,
                    refresh_token: adminSession.refresh_token,
                });
    
                if (sessionError) {
                    alert("Your session could not be restored. Please log in again.");
                    // Hard reload might be necessary if session is corrupted
                    window.location.reload();
                }
            }
    
            // 5. Fetch fresh data to show the new player
            await fetchData();
            setIsCreatingPlayer(false);
        }
    };


    const handleCancelCreatePlayer = () => {
        setNewPlayer({ fullName: '', email: '', password: '' });
        setNewPlayerAvatarFile(null);
        setNewPlayerAvatarPreview(null);
        setPlayerFormMessage({ type: '', text: '' });
    };
    
    const handleCreateTeam = async (e: React.FormEvent) => {
        e.preventDefault();
        if(newTeam.player1 === newTeam.player2) {
            alert("Please select two different players.");
            return;
        }
        const { error } = await supabase.from('teams').insert({ name: newTeam.name, player1_id: newTeam.player1, player2_id: newTeam.player2 });
        if(error) alert(`Error: ${error.message}`);
        else {
            alert('Team created!');
            setNewTeam({ name: '', player1: '', player2: '' });
            fetchData();
        }
    };

    const handleCreateTournament = async (e: React.FormEvent) => {
        e.preventDefault();
        const { error } = await supabase.from('tournaments').insert(newTournament);
        if (error) alert(`Error: ${error.message}`);
        else {
            alert('Tournament created!');
            setNewTournament({ name: '', date: '' });
            fetchData();
        }
    };
    
    const handleCreatePool = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!selectedTournament) {
            alert("Please select a tournament first.");
            return;
        }
        const { error } = await supabase.from('pools').insert({ name: newPool.name, tournament_id: selectedTournament.id });
        if (error) alert(`Error: ${error.message}`);
        else {
            alert('Pool created!');
            setNewPool({ name: '', tournamentId: selectedTournament.id });
            fetchData();
        }
    };

    // --- Pool Team Management ---
    const openPoolModal = (pool: Pool) => {
        setSelectedPool(pool);
        setTeamsToAdd([]);
        setIsPoolModalOpen(true);
    };

    const handleAddTeamsToPool = async () => {
        if (!selectedPool || teamsToAdd.length === 0) return;
        const records = teamsToAdd.map(team_id => ({ pool_id: selectedPool.id, team_id: team_id }));
        const { error } = await supabase.from('pool_teams').insert(records);
        if (error) alert(`Error adding teams: ${error.message}`);
        else {
            setTeamsToAdd([]);
            fetchTeamsInPool();
        }
    };

    const handleRemoveTeamFromPool = async (teamId: string) => {
        if (!selectedPool) return;
        const { error } = await supabase.from('pool_teams').delete().match({ pool_id: selectedPool.id, team_id: teamId });
        if (error) alert(`Error removing team: ${error.message}`);
        else fetchTeamsInPool();
    };
    
    const handleTeamSelection = (teamId: string) => {
        setTeamsToAdd(prev => prev.includes(teamId) ? prev.filter(id => id !== teamId) : [...prev, teamId]);
    };
    
    // --- Avatar Handlers ---
    const handleNewPlayerAvatarChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        if (e.target.files && e.target.files[0]) {
            const file = e.target.files[0];
            setNewPlayerAvatarFile(file);
            setNewPlayerAvatarPreview(URL.createObjectURL(file));
        }
    };

    const handleEditingItemAvatarChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        if (e.target.files && e.target.files[0]) {
            const file = e.target.files[0];
            setEditingItemAvatarFile(file);
            setEditingItemAvatarPreview(URL.createObjectURL(file));
        }
    };

    const tabs = ['club', 'players', 'teams', 'tournaments'];

    return (
        <div>
            <h1 className="text-3xl font-bold mb-6">Admin Dashboard</h1>
            <div className="flex border-b border-gray-700 mb-6">
                {tabs.map(tab => (
                    <button key={tab} onClick={() => setActiveTab(tab)}
                        className={`capitalize px-4 py-2 text-lg font-medium transition-colors duration-200 ${activeTab === tab ? 'text-accent border-b-2 border-accent' : 'text-medium hover:text-light'}`}>
                        {tab.replace('_', ' ')}
                    </button>
                ))}
            </div>
            {loading && <div className="flex justify-center items-center py-10"><Spinner /></div>}

            {!loading && (
                <div>
                    {activeTab === 'club' && (
                        <Card>
                            <h2 className="text-2xl font-semibold mb-4">Club Settings</h2>
                            <div className="space-y-4">
                                <Input label="Club Name" value={clubName} onChange={e => setClubName(e.target.value)} />
                                <Button onClick={handleUpdateClubName} disabled={isUpdatingClub}>
                                    {isUpdatingClub ? 'Updating...' : 'Update Name'}
                                </Button>
                            </div>
                        </Card>
                    )}

                    {activeTab === 'players' && (
                        <div className="grid md:grid-cols-2 gap-6">
                            <Card>
                                <h2 className="text-2xl font-semibold mb-4">Create Player</h2>
                                <form onSubmit={handleCreatePlayer} className="space-y-4">
                                    <div className="flex items-center gap-4">
                                        {newPlayerAvatarPreview ? (
                                            <img src={newPlayerAvatarPreview} alt="Avatar Preview" className="h-16 w-16 rounded-full object-cover" />
                                        ) : (
                                            <div className="h-16 w-16 rounded-full bg-primary flex items-center justify-center text-medium border border-gray-600">
                                                <span className="text-xs">No Image</span>
                                            </div>
                                        )}
                                        <Input type="file" label="Player Avatar" accept="image/*" onChange={handleNewPlayerAvatarChange} />
                                    </div>
                                    <Input placeholder="Full Name" value={newPlayer.fullName} onChange={e => setNewPlayer({ ...newPlayer, fullName: e.target.value })} required/>
                                    <Input type="email" placeholder="Email (for login)" value={newPlayer.email} onChange={e => setNewPlayer({ ...newPlayer, email: e.target.value })} required/>
                                    <Input type="password" placeholder="Password (min. 6 characters)" value={newPlayer.password} onChange={e => setNewPlayer({ ...newPlayer, password: e.target.value })} required/>
                                    <div className="flex gap-2">
                                        <Button type="submit" disabled={isCreatingPlayer} className="flex-grow">
                                            {isCreatingPlayer ? 'Creating...' : 'Create Player'}
                                        </Button>
                                        <Button type="button" onClick={handleCancelCreatePlayer} className="bg-medium text-light">
                                            Cancel
                                        </Button>
                                    </div>
                                     {playerFormMessage.text && (
                                        <p className={`text-sm text-center mt-2 ${playerFormMessage.type === 'error' ? 'text-red-500' : 'text-green-500'}`}>
                                            {playerFormMessage.text}
                                        </p>
                                    )}
                                </form>
                            </Card>
                             <Card>
                                <h2 className="text-2xl font-semibold mb-4">Existing Players ({players.length})</h2>
                                <ul className="space-y-2 max-h-96 overflow-y-auto">
                                    {players.map(p => (
                                        <li key={p.id} className="bg-primary p-2 rounded flex justify-between items-center">
                                            <div className="flex items-center gap-3">
                                                <Avatar url={p.avatar_url} name={p.full_name} sizeClass="h-10 w-10" />
                                                <div className="flex flex-col">
                                                    <span className="font-medium">{p.full_name}</span>
                                                    <span className="text-sm text-medium">{p.username}</span>
                                                </div>
                                            </div>
                                            <div className="flex items-center gap-2">
                                                <button onClick={() => openEditModal(p, 'player')} className="text-medium hover:text-accent transition-colors"><EditIcon /></button>
                                                <button onClick={() => handleDeletePlayer(p)} className="text-medium hover:text-red-500 transition-colors"><DeleteIcon /></button>
                                            </div>
                                        </li>
                                    ))}
                                </ul>
                            </Card>
                        </div>
                    )}
                    
                    {activeTab === 'teams' && (
                        <div className="grid md:grid-cols-2 gap-6">
                            <Card>
                                 <h2 className="text-2xl font-semibold mb-4">Create Team</h2>
                                <form onSubmit={handleCreateTeam} className="space-y-4">
                                    <Input placeholder="Team Name" value={newTeam.name} onChange={e => setNewTeam({...newTeam, name: e.target.value})} required/>
                                    <Select label="Player 1" value={newTeam.player1} onChange={e => setNewTeam({...newTeam, player1: e.target.value})} required>
                                        <option value="">Select Player 1</option>
                                        {players.map(p => <option key={p.id} value={p.id}>{p.full_name}</option>)}
                                    </Select>
                                    <Select label="Player 2" value={newTeam.player2} onChange={e => setNewTeam({...newTeam, player2: e.target.value})} required>
                                        <option value="">Select Player 2</option>
                                        {players.map(p => <option key={p.id} value={p.id}>{p.full_name}</option>)}
                                    </Select>
                                    <div className="flex gap-2">
                                        <Button type="submit" className="flex-grow">Create Team</Button>
                                        <Button type="button" onClick={() => setNewTeam({ name: '', player1: '', player2: '' })} className="bg-medium text-light">
                                            Cancel
                                        </Button>
                                    </div>
                                </form>
                            </Card>
                             <Card>
                                <h2 className="text-2xl font-semibold mb-4">Existing Teams ({teams.length})</h2>
                                <ul className="space-y-3 max-h-96 overflow-y-auto pr-2">
                                    {teams.map(t => (
                                      <li key={t.id} className="bg-primary p-3 rounded">
                                        <div className="flex justify-between items-center">
                                            <div>
                                                <p className="font-bold text-light">{t.name}</p>
                                                <p className="text-sm text-medium">{t.player1?.full_name || 'Player 1'} & {t.player2?.full_name || 'Player 2'}</p>
                                            </div>
                                            <div className="flex items-center gap-2">
                                                <button onClick={() => openEditModal(t, 'team')} className="text-medium hover:text-accent transition-colors"><EditIcon /></button>
                                                <button onClick={() => handleDeleteTeam(t.id)} className="text-medium hover:text-red-500 transition-colors"><DeleteIcon /></button>
                                            </div>
                                        </div>
                                      </li>
                                    ))}
                                </ul>
                            </Card>
                        </div>
                    )}

                    {activeTab === 'tournaments' && (
                        <div className="space-y-6">
                             <Card>
                                <h2 className="text-2xl font-semibold mb-4">Create Tournament</h2>
                                <form onSubmit={handleCreateTournament} className="space-y-4">
                                    <Input placeholder="Tournament Name" value={newTournament.name} onChange={e => setNewTournament({ ...newTournament, name: e.target.value })} required />
                                    <Input type="date" value={newTournament.date} onChange={e => setNewTournament({ ...newTournament, date: e.target.value })} required />
                                    <div className="flex gap-2">
                                        <Button type="submit" className="flex-grow">Create Tournament</Button>
                                         <Button type="button" onClick={() => setNewTournament({ name: '', date: '' })} className="bg-medium text-light">
                                            Cancel
                                        </Button>
                                    </div>
                                </form>
                            </Card>
                            
                            <Card>
                                <h2 className="text-2xl font-semibold mb-4">Manage Tournaments</h2>
                                <Select label="Select a Tournament to Manage" onChange={e => setSelectedTournament(tournaments.find(t => t.id === e.target.value) || null)}>
                                    <option value="">Select Tournament</option>
                                    {tournaments.map(t => <option key={t.id} value={t.id}>{t.name} ({new Date(t.date).toLocaleDateString()})</option>)}
                                </Select>

                                {selectedTournament && (
                                    <div className="mt-4 pt-4 border-t border-gray-700">
                                        <div className="flex justify-between items-start mb-4">
                                            <div>
                                                <h3 className="text-xl font-bold">{selectedTournament.name}</h3>
                                                <p className="text-medium">{new Date(selectedTournament.date).toLocaleDateString()}</p>
                                            </div>
                                            <div className="flex items-center gap-2">
                                                <button onClick={() => openEditModal(selectedTournament, 'tournament')} className="text-medium hover:text-accent transition-colors"><EditIcon /></button>
                                                <button onClick={() => handleDeleteTournament(selectedTournament.id)} className="text-medium hover:text-red-500 transition-colors"><DeleteIcon /></button>
                                            </div>
                                        </div>

                                        <div className="grid md:grid-cols-2 gap-6">
                                            <Card className="bg-primary">
                                                <h4 className="text-xl font-semibold mb-3">Create Pool</h4>
                                                <form onSubmit={handleCreatePool} className="flex gap-2">
                                                    <Input placeholder="Pool Name (e.g., Group A)" value={newPool.name} onChange={e => setNewPool({ ...newPool, name: e.target.value })} required />
                                                    <Button type="submit">Add</Button>
                                                </form>
                                            </Card>
                                            <Card className="bg-primary">
                                                <h4 className="text-xl font-semibold mb-3">Existing Pools ({pools.length})</h4>
                                                <ul className="space-y-2 max-h-60 overflow-y-auto">
                                                    {pools.map(pool => (
                                                        <li key={pool.id} className="bg-secondary p-2 rounded flex justify-between items-center">
                                                            <span className="font-medium">{pool.name}</span>
                                                            <div className="flex items-center gap-2">
                                                                <Button onClick={() => openPoolModal(pool)} className="py-1 px-2 text-sm">Manage Teams</Button>
                                                                <button onClick={() => openEditModal(pool, 'pool')} className="text-medium hover:text-accent transition-colors"><EditIcon /></button>
                                                                <button onClick={() => handleDeletePool(pool.id)} className="text-medium hover:text-red-500 transition-colors"><DeleteIcon /></button>
                                                            </div>
                                                        </li>
                                                    ))}
                                                </ul>
                                            </Card>
                                        </div>
                                    </div>
                                )}
                            </Card>
                        </div>
                    )}
                </div>
            )}

            {/* Edit Modal */}
            <Modal isOpen={isEditModalOpen} onClose={closeEditModal} title={`Edit ${modalType}`}>
                {editingItem && (
                    <form onSubmit={handleUpdateSubmit} className="space-y-4">
                        {modalType === 'player' && (
                            <>
                                <div className="flex items-center gap-4">
                                    <Avatar url={editingItemAvatarPreview || editingItem.avatar_url} name={editingItem.full_name} sizeClass="h-16 w-16" />
                                    <Input type="file" label="Change Avatar" accept="image/*" onChange={handleEditingItemAvatarChange} />
                                </div>
                                <Input label="Full Name" value={editingItem.full_name} onChange={e => setEditingItem({...editingItem, full_name: e.target.value})} />
                            </>
                        )}
                        {modalType === 'team' && (
                             <>
                                <Input label="Team Name" value={editingItem.name} onChange={e => setEditingItem({...editingItem, name: e.target.value})} />
                                <Select label="Player 1" value={editingItem.player1_id || editingItem.player1.id} onChange={e => setEditingItem({...editingItem, player1_id: e.target.value})} >
                                    {players.map(p => <option key={p.id} value={p.id}>{p.full_name}</option>)}
                                </Select>
                                 <Select label="Player 2" value={editingItem.player2_id || editingItem.player2.id} onChange={e => setEditingItem({...editingItem, player2_id: e.target.value})} >
                                    {players.map(p => <option key={p.id} value={p.id}>{p.full_name}</option>)}
                                </Select>
                            </>
                        )}
                         {modalType === 'tournament' && (
                             <>
                                <Input label="Tournament Name" value={editingItem.name} onChange={e => setEditingItem({...editingItem, name: e.target.value})} />
                                <Input label="Date" type="date" value={new Date(editingItem.date).toISOString().split('T')[0]} onChange={e => setEditingItem({...editingItem, date: e.target.value})} />
                            </>
                        )}
                        {modalType === 'pool' && (
                             <Input label="Pool Name" value={editingItem.name} onChange={e => setEditingItem({...editingItem, name: e.target.value})} />
                        )}
                        <div className="flex justify-end gap-2 mt-4">
                            <Button type="button" onClick={closeEditModal} className="bg-medium text-light">Cancel</Button>
                            <Button type="submit">Save Changes</Button>
                        </div>
                    </form>
                )}
            </Modal>

            {/* Pool Team Management Modal */}
            <Modal isOpen={isPoolModalOpen} onClose={() => setIsPoolModalOpen(false)} title={`Manage Teams in ${selectedPool?.name}`}>
                {isPoolModalLoading ? <Spinner /> : (
                    <div className="space-y-4">
                        <div>
                            <h3 className="text-lg font-semibold mb-2">Add Teams</h3>
                            <div className="max-h-40 overflow-y-auto space-y-1 bg-primary p-2 rounded">
                                {teams.filter(t => !teamsInPool.includes(t.id)).map(team => (
                                    <label key={team.id} className="flex items-center gap-2 p-1 rounded hover:bg-secondary cursor-pointer">
                                        <input type="checkbox" checked={teamsToAdd.includes(team.id)} onChange={() => handleTeamSelection(team.id)} className="form-checkbox bg-primary border-gray-600 text-accent focus:ring-accent"/>
                                        <span>{team.name}</span>
                                    </label>
                                ))}
                            </div>
                            <Button onClick={handleAddTeamsToPool} disabled={teamsToAdd.length === 0} className="mt-2 w-full">Add Selected</Button>
                        </div>
                        <div>
                             <h3 className="text-lg font-semibold mb-2">Teams in Pool ({teamsInPool.length})</h3>
                             <ul className="max-h-40 overflow-y-auto space-y-1 bg-primary p-2 rounded">
                                {teamsInPool.map(teamId => {
                                    const team = teams.find(t => t.id === teamId);
                                    return (
                                        <li key={teamId} className="flex justify-between items-center p-1 rounded bg-secondary">
                                            <span>{team?.name || 'Unknown Team'}</span>
                                            <button onClick={() => handleRemoveTeamFromPool(teamId)} className="text-red-500 hover:text-red-400 text-xs">Remove</button>
                                        </li>
                                    );
                                })}
                            </ul>
                        </div>
                    </div>
                )}
            </Modal>
        </div>
    );
};

export default AdminPage;
