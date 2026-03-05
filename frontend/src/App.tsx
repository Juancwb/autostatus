import { useEffect, useState } from 'react'
import { api, csrf } from './lib/api';

type Health = {
  status: string;
  app: string;
};

export default function App() {
  const [health, setHealth] = useState<Health | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    (async () => {
      try {
        await csrf();
        const response = await api.get<Health>("/api/v1/health");
        setHealth(response.data);
      } catch (err: any) {
        setError(err?.message ?? "Erro desconhecido");
        console.error(err);
      }
    })();
  }, []);

  return (
    <div style={{ padding: "2rem" }}>
      <h1>Essa porra foi feita em react</h1>

      {error && <p><strong>Erro:</strong> {error}</p>}

      <pre>{JSON.stringify(health, null, 2)}</pre>
    </div>
  );
}