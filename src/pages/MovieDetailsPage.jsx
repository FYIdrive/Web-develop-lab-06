import { useEffect, useState } from 'react';
import { useLocation, useNavigate, useParams } from 'react-router-dom';

const API_KEY = 'd6b40981';

function MovieDetailsPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const location = useLocation();
  const [movie, setMovie] = useState(location.state?.movie || null);
  const [status, setStatus] = useState(location.state?.movie ? 'success' : 'loading');
  const [error, setError] = useState(null);

  useEffect(() => {
    const controller = new AbortController();

    async function loadMovie() {
      setStatus('loading');
      setError(null);
      try {
        const response = await fetch(
          `https://www.omdbapi.com/?i=${encodeURIComponent(id)}&plot=full&apikey=${API_KEY}`,
          { signal: controller.signal }
        );
        if (!response.ok) throw new Error('Ошибка сети');
        const data = await response.json();
        if (data.Response === 'False') throw new Error(data.Error || 'Фильм не найден');
        setMovie(data);
        setStatus('success');
      } catch (err) {
        if (err.name !== 'AbortError') {
          setError(err.message || 'Не удалось загрузить данные');
          setStatus('error');
        }
      }
    }

    loadMovie();
    return () => controller.abort();
  }, [id]);

  const posterUrl =
    movie?.Poster && movie.Poster !== 'N/A'
      ? movie.Poster
      : 'https://placehold.co/300x450?text=No+Poster';

  return (
    <main className="movie-details">
      <button className="back-button" type="button" onClick={() => navigate(-1)}>
        Назад
      </button>

      {status === 'loading' && <p>Загрузка...</p>}
      {status === 'error' && <p className="error">Ошибка: {error}</p>}
      {status === 'success' && movie && (
        <article className="movie-details__card">
          <img src={posterUrl} alt={movie.Title} />
          <div>
            <h1>{movie.Title}</h1>
            {movie.Year && <p><strong>Год:</strong> {movie.Year}</p>}
            {movie.Runtime && <p><strong>Длительность:</strong> {movie.Runtime}</p>}
            {movie.Genre && <p><strong>Жанр:</strong> {movie.Genre}</p>}
            {movie.Director && <p><strong>Режиссер:</strong> {movie.Director}</p>}
            {movie.Actors && <p><strong>В ролях:</strong> {movie.Actors}</p>}
            {movie.imdbRating && <p><strong>Рейтинг IMDb:</strong> {movie.imdbRating}</p>}
            {movie.Plot && movie.Plot !== 'N/A' && (
              <p className="movie-details__plot">{movie.Plot}</p>
            )}
          </div>
        </article>
      )}
    </main>
  );
}

export default MovieDetailsPage;
