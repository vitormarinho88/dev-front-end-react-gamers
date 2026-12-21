import { useEffect, useState } from 'react';
import { toast } from 'react-toastify';
import { api } from '../services/api.js';

export function useApiList(path) {
  const [items, setItems] = useState([]);

  useEffect(() => {
    const controller = new AbortController();
    const { signal } = controller;
    api.get(path, { signal }).then(
      ({ data }) => {
        if (!signal.aborted) setItems(data);
      },
      (error) => {
        if (signal.aborted || error.response?.status === 401) return;
        toast.error(
          error.response?.status === 403
            ? 'Acesso não autorizado.'
            : 'Não foi possível carregar os dados.',
        );
      },
    );
    return () => controller.abort();
  }, [path]);

  return [items, setItems];
}
