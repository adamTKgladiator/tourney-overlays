import { useEffect, useState } from 'react'
import { Trophy, Users, Twitch } from 'lucide-react'
import { createClient } from '../lib/supabase/client'

interface Player {
  id: string
  name: string
  twitch_channel: string | null
}

interface Match {
  id: string
  player1_id: string
  player2_id: string
  player1_score: number
  player2_score: number
  status: string
  best_of: number
  players: {
    player1: Player
    player2: Player
  }
}

interface MatchOverlayProps {
  matchId?: string
  tournamentId?: string
  theme?: 'dark' | 'light' | 'tournament'
}

export default function MatchOverlay({ 
  matchId, 
  tournamentId,
  theme = 'dark' 
}: MatchOverlayProps) {
  const [match, setMatch] = useState<Match | null>(null)
  const [loading, setLoading] = useState(true)
  const supabase = createClient()

  useEffect(() => {
    if (matchId) {
      fetchMatch(matchId)
    } else if (tournamentId) {
      fetchLatestMatch(tournamentId)
    }
  }, [matchId, tournamentId])

  const fetchMatch = async (id: string) => {
    try {
      const { data, error } = await supabase
        .from('matches')
        .select(`
          *,
          player1:players!player1_id(*),
          player2:players!player2_id(*)
        `)
        .eq('id', id)
        .single()

      if (error) throw error
      if (data) {
        setMatch({
          ...data,
          players: {
            player1: data.player1,
            player2: data.player2
          }
        })
      }
    } catch (error) {
      console.error('Error fetching match:', error)
    } finally {
      setLoading(false)
    }
  }

  const fetchLatestMatch = async (tournamentId: string) => {
    try {
      const { data, error } = await supabase
        .from('matches')
        .select(`
          *,
          player1:players!player1_id(*),
          player2:players!player2_id(*)
        `)
        .eq('tournament_id', tournamentId)
        .eq('status', 'live')
        .order('start_time', { ascending: false })
        .limit(1)
        .single()

      if (error && error.code !== 'PGRST116') throw error
      
      if (data) {
        setMatch({
          ...data,
          players: {
            player1: data.player1,
            player2: data.player2
          }
        })
      }
    } catch (error) {
      console.error('Error fetching latest match:', error)
    } finally {
      setLoading(false)
    }
  }

  const getThemeClasses = () => {
    switch (theme) {
      case 'light':
        return 'bg-gradient-to-r from-gray-100 to-gray-300 text-gray-900'
      case 'tournament':
        return 'bg-gradient-to-r from-purple-900 via-blue-900 to-purple-900 text-white'
      default:
        return 'bg-gradient-to-r from-gray-900 via-gray-800 to-gray-900 text-white'
    }
  }

  const getScoreClasses = (isLeading: boolean) => {
    if (theme === 'tournament') {
      return isLeading 
        ? 'bg-gradient-to-r from-yellow-500 to-yellow-600 text-black' 
        : 'bg-gray-800 text-white'
    }
    return isLeading 
      ? 'bg-gradient-to-r from-green-600 to-green-700 text-white' 
      : 'bg-gray-700 text-white'
  }

  if (loading) {
    return (
      <div className="w-full h-screen flex items-center justify-center">
        <div className="text-xl">Loading match...</div>
      </div>
    )
  }

  if (!match) {
    return (
      <div className="w-full h-screen flex items-center justify-center">
        <div className="text-xl text-gray-500">No active match found</div>
      </div>
    )
  }

  const player1 = match.players.player1
  const player2 = match.players.player2
  const player1Leading = match.player1_score > match.player2_score
  const player2Leading = match.player2_score > match.player1_score

  return (
    <div className={`w-full min-h-screen ${getThemeClasses()} p-8 font-sans`}>
      {/* Tournament Header */}
      <div className="max-w-6xl mx-auto mb-12">
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-3">
            <Trophy className="w-8 h-8 text-yellow-500" />
            <h1 className="text-3xl font-bold">Winter Championship 2024</h1>
          </div>
          <div className="flex items-center gap-2 bg-black/30 px-4 py-2 rounded-lg">
            <Users className="w-5 h-5" />
            <span className="text-lg">Round</span>
          </div>
        </div>
        
        <div className="text-center mb-2">
          <div className="inline-block bg-red-600 text-white px-4 py-1 rounded-full text-sm font-bold animate-pulse">
            ● LIVE
          </div>
        </div>
      </div>

      {/* Match Container */}
      <div className="max-w-6xl mx-auto">
        <div className="grid grid-cols-2 gap-8">
          {/* Player 1 */}
          <div className="relative group">
            <div className="bg-black/40 backdrop-blur-lg rounded-2xl p-8 border-2 border-gray-700 hover:border-blue-500 transition-all duration-300">
              <div className="flex items-center justify-between mb-6">
                <div className="flex items-center gap-4">
                  <div className="w-16 h-16 bg-gradient-to-br from-blue-500 to-purple-600 rounded-full flex items-center justify-center text-2xl font-bold">
                    {player1.name.charAt(0)}
                  </div>
                  <div>
                    <h2 className="text-4xl font-bold">{player1.name}</h2>
                    {player1.twitch_channel && (
                      <a 
                        href={`https://twitch.tv/${player1.twitch_channel}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="flex items-center gap-2 text-purple-400 hover:text-purple-300 transition-colors mt-2"
                      >
                        <Twitch className="w-5 h-5" />
                        <span className="text-lg">twitch.tv/{player1.twitch_channel}</span>
                      </a>
                    )}
                  </div>
                </div>
              </div>
              
              <div className="mt-8">
                <div className={`text-8xl font-bold text-center py-6 rounded-xl ${getScoreClasses(player1Leading)}`}>
                  {match.player1_score}
                </div>
              </div>
            </div>
            
            {/* VS Badge */}
            <div className="absolute top-1/2 -right-4 transform -translate-y-1/2">
              <div className="bg-gradient-to-r from-red-600 to-orange-500 text-white w-16 h-16 rounded-full flex items-center justify-center text-2xl font-bold shadow-xl border-4 border-black/50">
                VS
              </div>
            </div>
          </div>

          {/* Player 2 */}
          <div className="relative group">
            <div className="bg-black/40 backdrop-blur-lg rounded-2xl p-8 border-2 border-gray-700 hover:border-red-500 transition-all duration-300">
              <div className="flex items-center justify-between mb-6">
                <div className="flex items-center gap-4">
                  <div className="w-16 h-16 bg-gradient-to-br from-red-500 to-orange-600 rounded-full flex items-center justify-center text-2xl font-bold">
                    {player2.name.charAt(0)}
                  </div>
                  <div>
                    <h2 className="text-4xl font-bold">{player2.name}</h2>
                    {player2.twitch_channel && (
                      <a 
                        href={`https://twitch.tv/${player2.twitch_channel}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="flex items-center gap-2 text-purple-400 hover:text-purple-300 transition-colors mt-2"
                      >
                        <Twitch className="w-5 h-5" />
                        <span className="text-lg">twitch.tv/{player2.twitch_channel}</span>
                      </a>
                    )}
                  </div>
                </div>
              </div>
              
              <div className="mt-8">
                <div className={`text-8xl font-bold text-center py-6 rounded-xl ${getScoreClasses(player2Leading)}`}>
                  {match.player2_score}
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Best of Series */}
        <div className="mt-12 text-center">
          <div className="inline-block bg-black/50 backdrop-blur-md px-6 py-3 rounded-xl">
            <div className="flex items-center gap-4">
              <span className="text-xl">Best of {match.best_of}</span>
              <div className="flex gap-2">
                {Array.from({ length: match.best_of }).map((_, i) => (
                  <div 
                    key={i}
                    className={`w-3 h-3 rounded-full ${
                      i < match.player1_score && i < match.player2_score 
                        ? 'bg-gray-600'
                        : i < match.player1_score 
                        ? 'bg-blue-500' 
                        : i < match.player2_score 
                        ? 'bg-red-500' 
                        : 'bg-gray-700'
                    }`}
                  />
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Footer */}
      <div className="max-w-6xl mx-auto mt-16 text-center text-gray-400">
        <p className="text-lg">Tournament Overlay System • Powered by Vercel & Supabase</p>
      </div>
    </div>
  )
}