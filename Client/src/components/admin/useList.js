import { useCallback, useEffect, useState } from "react";

/**
 * Loads one page of an admin list. `params` (search, filters) reset to page 1 when they change;
 * the search term is debounced so typing doesn't fire a request per key.
 */
export function useList(fetchPage, params, { limit = 20, debounce = 300 } = {}) {
  const key = JSON.stringify(params);
  const [page, setPage] = useState({ key, n: 1 });
  const [debounced, setDebounced] = useState(key);
  const [result, setResult] = useState({ key: null, rows: [], meta: null, error: "" });
  const [tick, setTick] = useState(0);

  useEffect(() => {
    const t = setTimeout(() => setDebounced(key), debounce);
    return () => clearTimeout(t);
  }, [key, debounce]);

  // New filters start again at page 1, and stay there if the old filters come back later.
  if (page.key !== key) setPage({ key, n: 1 });
  const n = page.key === key ? page.n : 1;
  const want = `${debounced}|${n}|${tick}`;

  useEffect(() => {
    let live = true;
    fetchPage({ ...JSON.parse(debounced), page: n, limit })
      .then((res) => live && setResult({ key: want, rows: res.data, meta: res.meta, error: "" }))
      .catch((err) => live && setResult((r) => ({ ...r, key: want, error: err.message })));
    return () => {
      live = false;
    };
  }, [fetchPage, debounced, n, limit, want]);

  const reload = useCallback(() => setTick((t) => t + 1), []);
  const goTo = useCallback((p) => setPage({ key, n: p }), [key]);
  const patch = useCallback((fn) => setResult((r) => ({ ...r, rows: fn(r.rows) })), []);

  return { rows: result.rows, meta: result.meta, error: result.error, loading: result.key !== want, page: n, goTo, reload, patch };
}
