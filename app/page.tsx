import MatchOverlay from "../components/matchOverlay";

export default function Home() {
  return (
    <main>
      <MatchOverlay 
        tournamentId="your-tournament-id" // Get this from your Supabase database
        theme="tournament"
      />
    </main>
  )
}