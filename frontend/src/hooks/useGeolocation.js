import { useEffect, useState } from 'react';
import { watchLocation, clearWatch } from '../utils';

export function useGeolocation(active = false) {
  const [location, setLocation] = useState(null);
  const [error, setError] = useState(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!active) {
      setLocation(null);
      setError(null);
      return;
    }
    setLoading(true);
    const watchId = watchLocation(
      (loc) => {
        setLocation(loc);
        setLoading(false);
        setError(null);
      },
      (err) => {
        setError(err.message);
        setLoading(false);
      }
    );
    return () => clearWatch(watchId);
  }, [active]);

  return { location, error, loading };
}
