import { useEffect, useState } from 'react';
import { getJson } from '../api/client.js';

type Suggestion = { title: string; reason?: string };

const demoUserEmail = 'mona@example.com';

export default function Workouts() {
  const [suggestions, setSuggestions] = useState<Suggestion[] | null>(null);
  const [error, setError] = useState('');

  useEffect(() => {
    getJson<{ suggestions: Suggestion[] }>(
      `/api/workouts/suggestions/${encodeURIComponent(demoUserEmail)}`,
    )
      .then((data) => setSuggestions(data.suggestions))
      .catch((requestError: Error) => setError(requestError.message));
  }, []);

  return (
    <section className="card h-100">
      <div className="card-body">
        <h2 className="h4">Workout suggestions</h2>
        {error && <p role="alert">Unable to load workout suggestions: {error}</p>}
        {!error && suggestions === null && <p role="status">Loading workout suggestions...</p>}
        {!error && suggestions?.length === 0 && <p>No workout suggestions available.</p>}
        {!error && suggestions && suggestions.length > 0 && (
          <ul>
            {suggestions.map((suggestion, index) => (
              <li key={`${suggestion.title}-${index}`}>
                {suggestion.title}
                {suggestion.reason ? ` — ${suggestion.reason}` : ''}
              </li>
            ))}
          </ul>
        )}
      </div>
    </section>
  );
}
