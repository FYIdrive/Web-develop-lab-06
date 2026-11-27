import { useEffect, useRef, useState } from 'react';
import MovieCard from '../Components/MovieCard';

const API_KEY = 'd6b40981';
const HISTORY_KEY = 'movie-search-history';
const HISTORY_LIMIT = 5;

function readHistory() {
  try {
    const value = JSON.parse(localStorage.getItem(HISTORY_KEY) || '[]');
    return Array.isArray(value)
      ? value.filter((item) => typeof item === 'string').slice(0, HISTORY_LIMIT)
      : [];
  } catch {
    return [];
  }
}

function SearchPage() {
  const [query, setQuery] = useState('');
  const [history, setHistory] = useState(readHistory);
  const [yearFrom, setYearFrom] = useState('');
  const [yearTo, setYearTo] = useState('');
  const [movies, setMovies] = useState([]);
  const [page, setPage] = useState(1);
  const [totalResults, setTotalResults] = useState(0);
  const [status, setStatus] = useState('idle');
  const [error, setError] = useState(null);
  const [detailsById, setDetailsById] = useState({});
  const [loadingIds, setLoadingIds] = useState(new Set());

  const searchControllerRef = useRef(null);
  const detailsCacheRef = useRef({});
  const detailsLoadingRef = useRef(new Set());

  useEffect(() => {
    try {
      localStorage.setItem(HISTORY_KEY, JSON.stringify(history));
    } catch (err) {
      console.error('Failed to save search history:', err);
    }
  }, [history]);

  async function fetchDetails(imdbID) {
    if (
      !imdbID ||
      detailsCacheRef.current[imdbID] ||
      detailsLoadingRef.current.has(imdbID)
    ) {
      return;
    }

    detailsLoadingRef.current.add(imdbID);
    setLoadingIds((previous) => new Set(previous).add(imdbID));

    try {
      const response = await fetch(
        `https://www.omdbapi.com/?i=${encodeURIComponent(imdbID)}&plot=short&apikey=${API_KEY}`
      );
      if (!response.ok) throw new Error('Ошибка сети');
      const data = await response.json();
      detailsCacheRef.current[imdbID] = data;
      setDetailsById((previous) => ({ ...previous, [imdbID]: data }));
    } catch (err) {
      console.error('Failed to load movie details:', err);
    } finally {
      detailsLoadingRef.current.delete(imdbID);
      setLoadingIds((previous) => {
        const next = new Set(previous);
        next.delete(imdbID);
        return next;
      });
    }
  }

  async function fetchMovies(searchQuery = query, searchPage = page) {
    const trimmedQuery = searchQuery.trim();

    if (searchControllerRef.current) {
      searchControllerRef.current.abort();
    }

    if (!trimmedQuery) {
      setMovies([]);
      setTotalResults(0);
      setStatus('idle');
      setError(null);
      return;
    }

    const controller = new AbortController();
    searchControllerRef.current = controller;
    setStatus('loading');
    setError(null);

    setHistory((previous) => [
      trimmedQuery,
      ...previous.filter(
        (item) => item.toLocaleLowerCase() !== trimmedQuery.toLocaleLowerCase()
      ),
    ].slice(0, HISTORY_LIMIT));

    try {
      const response = await fetch(
        `https://www.omdbapi.com/?s=${encodeURIComponent(trimmedQuery)}&page=${searchPage}&apikey=${API_KEY}`,
        { signal: controller.signal }
      );
      if (!response.ok) throw new Error('Ошибка сети');
      const data = await response.json();
      if (controller.signal.aborted) return;

      if (data.Response === 'False') {
        setMovies([]);
        setTotalResults(0);
        setStatus('error');
        setError(data.Error || 'Ничего не найдено');
        return;
      }

      const resultMovies = data.Search || [];
      setMovies(resultMovies);
      setTotalResults(Number(data.totalResults) || 0);
      setStatus('success');
      resultMovies.forEach((movie) => fetchDetails(movie.imdbID));
    } catch (err) {
      if (err.name !== 'AbortError') {
        setMovies([]);
        setStatus('error');
        setError(err.message || 'Не удалось выполнить запрос');
      }
    }
  }

  useEffect(() => {
    if (query.trim().length < 3) {
      if (searchControllerRef.current) searchControllerRef.current.abort();
      return undefined;
    }

    const timeoutId = setTimeout(() => fetchMovies(query, page), 500);
    return () => clearTimeout(timeoutId);
  }, [query, page]);

  useEffect(() => () => {
    if (searchControllerRef.current) searchControllerRef.current.abort();
  }, []);

  function submitSearch(event) {
    event.preventDefault();
    if (page !== 1) {
      setPage(1);
    } else {
      fetchMovies(query, 1);
    }
  }

  const yearRangeInvalid =
    yearFrom !== '' && yearTo !== '' && Number(yearFrom) > Number(yearTo);
  const filteredMovies = movies.filter((movie) => {
    const year = Number.parseInt(movie.Year, 10);
    return (
      !yearRangeInvalid &&
      Number.isFinite(year) &&
      (yearFrom === '' || year >= Number(yearFrom)) &&
      (yearTo === '' || year <= Number(yearTo))
    );
  });
  const maxPage = Math.min(100, Math.ceil(totalResults / 10));

  return (
    <main>
      <h1>Поиск фильмов</h1>
      <form className="search-panel" onSubmit={submitSearch}>
        <input
          value={query}
          onChange={(event) => {
            const nextQuery = event.target.value;
            setQuery(nextQuery);
            setPage(1);
            if (nextQuery.trim().length < 3) {
              if (searchControllerRef.current) searchControllerRef.current.abort();
              setMovies([]);
              setTotalResults(0);
              setStatus('idle');
              setError(null);
            }
          }}
          placeholder="Введите название фильма"
          aria-label="Название фильма"
        />
        <button type="submit" disabled={query.trim().length < 3 || status === 'loading'}>
          Найти
        </button>
      </form>

      <div className="year-filter" aria-label="Фильтр по году">
        <label>
          Год от
          <input
            type="number"
            min="1888"
            max="2100"
            value={yearFrom}
            onChange={(event) => setYearFrom(event.target.value)}
          />
        </label>
        <label>
          Год до
          <input
            type="number"
            min="1888"
            max="2100"
            value={yearTo}
            onChange={(event) => setYearTo(event.target.value)}
          />
        </label>
      </div>

      {history.length > 0 && (
        <section className="search-history" aria-label="Последние запросы">
          <span>Последние запросы:</span>
          <div className="search-history__items">
            {history.map((item) => (
              <button
                key={item}
                type="button"
                onClick={() => {
                  setPage(1);
                  setQuery(item);
                }}
              >
                {item}
              </button>
            ))}
          </div>
        </section>
      )}

      {status === 'idle' && <p className="empty-state">Введите название фильма.</p>}
      {status === 'loading' && <p className="empty-state">Загрузка...</p>}
      {status === 'error' && <p className="error">Ошибка: {error}</p>}
      {yearRangeInvalid && <p className="empty-state">Год «от» не может быть больше года «до».</p>}

      {status === 'success' && (
        <>
          {filteredMovies.length > 0 ? (
            <div className="movie-list">
              {filteredMovies.map((movie) => (
                <MovieCard
                  key={movie.imdbID}
                  movie={movie}
                  details={detailsById[movie.imdbID]}
                  isLoading={loadingIds.has(movie.imdbID)}
                />
              ))}
            </div>
          ) : !yearRangeInvalid ? (
            <p className="empty-state">На этой странице нет фильмов за выбранные годы.</p>
          ) : null}

          <nav className="pagination" aria-label="Страницы результатов">
            <button
              type="button"
              onClick={() => setPage((current) => Math.max(1, current - 1))}
              disabled={page <= 1 || status === 'loading'}
            >
              Предыдущая
            </button>
            <span>Страница {page} из {Math.max(1, maxPage)}</span>
            <button
              type="button"
              onClick={() => setPage((current) => current + 1)}
              disabled={page >= maxPage || status === 'loading'}
            >
              Следующая
            </button>
          </nav>
        </>
      )}
    </main>
  );
}

export default SearchPage;
