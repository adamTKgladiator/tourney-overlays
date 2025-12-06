'use client'

import { useEffect, useState } from 'react'
import { RefreshCw, Plus, Edit, Trash2 } from 'lucide-react'
import { createClient } from '../../lib/supabase/client'

interface Player {
  id: string
  name: string
  twitch_channel: string
}

interface Match {
  id: string
  player1_id: string
  player2_id: string
  player1_score: number
  player2_score: number
  status: string
  round_number: number
  players: {
    player1: Player
    player2: Player
  }
}

export default function AdminPage() {
  const [matches, setMatches] = useState<Match[]>([])
  const [players, setPlayers] = useState<Player[]>([])
  const [loading, setLoading] = useState(true)
  const [newMatch, setNewMatch] = useState({
    player1_id: '',
    player2_id: '',
    round_number: 1,
    status: 'upcoming'
  })
  
  const supabase = createClient()

  useEffect(() => {
    fetchData()
  }, [])

  const fetchData = async () => {
    try {
      const [matchesRes, playersRes] = await Promise.all([
        supabase
          .from('matches')
          .select(`
            *,
            player1:players!player1_id(*),
            player2:players!player2_id(*)
          `)
          .order('created_at', { ascending: false }),
        supabase
          .from('players')
          .select('*')
          .order('name')
      ])

      if (matchesRes.error) throw matchesRes.error
      if (playersRes.error) throw playersRes.error

      setMatches(matchesRes.data || [])
      setPlayers(playersRes.data || [])
    } catch (error) {
      console.error('Error fetching data:', error)
    } finally {
      setLoading(false)
    }
  }

  const createMatch = async () => {
    try {
      const { error } = await supabase
        .from('matches')
        .insert([newMatch])

      if (error) throw error
      
      setNewMatch({
        player1_id: '',
        player2_id: '',
        round_number: 1,
        status: 'upcoming'
      })
      fetchData()
    } catch (error) {
      console.error('Error creating match:', error)
    }
  }

  const updateScore = async (matchId: string, player: 'player1' | 'player2', increment: boolean) => {
    try {
      const match = matches.find(m => m.id === matchId)
      if (!match) return

      const newScore = increment 
        ? match[`${player}_score`] + 1
        : Math.max(0, match[`${player}_score`] - 1)

      const { error } = await supabase
        .from('matches')
        .update({ [`${player}_score`]: newScore })
        .eq('id', matchId)

      if (error) throw error
      fetchData()
    } catch (error) {
      console.error('Error updating score:', error)
    }
  }

  const updateStatus = async (matchId: string, status: string) => {
    try {
      const { error } = await supabase
        .from('matches')
        .update({ status })
        .eq('id', matchId)

      if (error) throw error
      fetchData()
    } catch (error) {
      console.error('Error updating status:', error)
    }
  }

  if (loading) {
    return <div className="p-8">Loading...</div>
  }

  return (
    <div className="p-8 max-w-6xl mx-auto">
      <h1 className="text-3xl font-bold mb-8">Tournament Admin</h1>
      
      {/* Create New Match */}
      <div className="bg-white rounded-lg shadow p-6 mb-8">
        <h2 className="text-xl font-semibold mb-4">Create New Match</h2>
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          <select
            className="border rounded-lg p-2"
            value={newMatch.player1_id}
            onChange={(e) => setNewMatch({...newMatch, player1_id: e.target.value})}
          >
            <option value="">Select Player 1</option>
            {players.map(player => (
              <option key={player.id} value={player.id}>
                {player.name}
              </option>
            ))}
          </select>
          
          <select
            className="border rounded-lg p-2"
            value={newMatch.player2_id}
            onChange={(e) => setNewMatch({...newMatch, player2_id: e.target.value})}
          >
            <option value="">Select Player 2</option>
            {players.map(player => (
              <option key={player.id} value={player.id}>
                {player.name}
              </option>
            ))}
          </select>
          
          <input
            type="number"
            className="border rounded-lg p-2"
            placeholder="Round Number"
            value={newMatch.round_number}
            onChange={(e) => setNewMatch({...newMatch, round_number: parseInt(e.target.value)})}
          />
          
          <button
            onClick={createMatch}
            className="bg-blue-600 text-white rounded-lg p-2 hover:bg-blue-700 transition flex items-center justify-center gap-2"
          >
            <Plus className="w-5 h-5" />
            Create Match
          </button>
        </div>
      </div>

      {/* Matches List */}
      <div className="space-y-4">
        {matches.map(match => (
          <div key={match.id} className="bg-white rounded-lg shadow p-6">
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center gap-4">
                <span className="bg-gray-100 px-3 py-1 rounded-full">
                  Round {match.round_number}
                </span>
                <select
                  className="border rounded-lg p-2"
                  value={match.status}
                  onChange={(e) => updateStatus(match.id, e.target.value)}
                >
                  <option value="upcoming">Upcoming</option>
                  <option value="live">Live</option>
                  <option value="completed">Completed</option>
                </select>
              </div>
              <button
                onClick={() => fetchData()}
                className="flex items-center gap-2 text-gray-600"
              >
                <RefreshCw className="w-4 h-4" />
                Refresh
              </button>
            </div>
            
            <div className="grid grid-cols-2 gap-8">
              {/* Player 1 */}
              <div className="text-center">
                <h3 className="text-2xl font-bold mb-2">
                  {match.players.player1.name}
                </h3>
                <div className="flex items-center justify-center gap-4">
                  <button
                    onClick={() => updateScore(match.id, 'player1', false)}
                    className="bg-gray-200 w-10 h-10 rounded-full flex items-center justify-center"
                  >
                    -
                  </button>
                  <span className="text-4xl font-bold">{match.player1_score}</span>
                  <button
                    onClick={() => updateScore(match.id, 'player1', true)}
                    className="bg-gray-200 w-10 h-10 rounded-full flex items-center justify-center"
                  >
                    +
                  </button>
                </div>
                {match.players.player1.twitch_channel && (
                  <p className="text-purple-600 mt-2">
                    twitch.tv/{match.players.player1.twitch_channel}
                  </p>
                )}
              </div>
              
              {/* Player 2 */}
              <div className="text-center">
                <h3 className="text-2xl font-bold mb-2">
                  {match.players.player2.name}
                </h3>
                <div className="flex items-center justify-center gap-4">
                  <button
                    onClick={() => updateScore(match.id, 'player2', false)}
                    className="bg-gray-200 w-10 h-10 rounded-full flex items-center justify-center"
                  >
                    -
                  </button>
                  <span className="text-4xl font-bold">{match.player2_score}</span>
                  <button
                    onClick={() => updateScore(match.id, 'player2', true)}
                    className="bg-gray-200 w-10 h-10 rounded-full flex items-center justify-center"
                  >
                    +
                  </button>
                </div>
                {match.players.player2.twitch_channel && (
                  <p className="text-purple-600 mt-2">
                    twitch.tv/{match.players.player2.twitch_channel}
                  </p>
                )}
              </div>
            </div>
            
            <div className="text-center mt-4 text-gray-500">
              Match ID: {match.id}
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}