import { useEffect, useState } from 'react';
import { getJson } from '../api/client.js';

type Activity = {
  type: string;
  minutes?: number;
  points?: number;
};

export default function Activities() {
  const [activities, setActivities] = useState<Activity[] | null>(null);
  const [error, setError] = useState('');

  useEffect(() => {
    getJson<{ activities: Activity[] }>('/api/activities')
      .then((data) => setActivities(data.activities))
      .catch((requestError: Error) => setError(requestError.message));
  }, []);

  return (
    <section className="card h-100">
      <div className="card-body">
        <h2 className="h4">Activities</h2>
        {error && <p role="alert">Unable to load activities: {error}</p>}
        {!error && activities === null && <p role="status">Loading activities...</p>}
        {!error && activities?.length === 0 && <p>No activities available.</p>}
        {!error && activities && activities.length > 0 && (
          <ul>
            {activities.map((activity, index) => (
              <li key={`${activity.type}-${index}`}>
                {activity.type}
                {activity.minutes !== undefined ? ` — ${activity.minutes} minutes` : ''}
                {activity.points !== undefined ? ` — ${activity.points} points` : ''}
              </li>
            ))}
          </ul>
        )}
      </div>
    </section>
  );
}
