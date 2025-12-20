import { Link, useParams } from "react-router-dom";

export default function GameWait() {
  const { id } = useParams();
  return (
    <div className="max-w-3xl mx-auto p-4 text-center">
      <h1 className="text-2xl font-semibold text-gray-900">You joined Game #{id}</h1>
      <p className="text-gray-600 mt-2">Waiting for the game to start or results to be available...</p>
      <div className="mt-6">
        <Link to={`/games`} className="text-primary-700 hover:text-primary-900">Back to Games</Link>
      </div>
    </div>
  );
}
