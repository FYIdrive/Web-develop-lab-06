import { Link } from 'react-router-dom';

function MovieCard({ movie, details, isLoading }) {
  const posterUrl =
    movie.Poster && movie.Poster !== 'N/A'
      ? movie.Poster
      : 'https://placehold.co/300x450?text=No+Poster';

  return (
    <Link
      className="movie-card-link"
      to={`/movie/${movie.imdbID}`}
      state={{ movie }}
    >
      <article className="movie-card">
        <img src={posterUrl} alt={movie.Title} />
        <div className="movie-card__content">
          <h3>{movie.Title}</h3>
          <p><strong>Год:</strong> {movie.Year}</p>
          {isLoading ? (
            <div className="movie-card__loading" aria-live="polite">
              <span className="movie-card__spinner" aria-hidden="true" />
              <span>Загрузка описания...</span>
            </div>
          ) : (
            <p className="movie-card__plot">
              {details?.Plot && details.Plot !== 'N/A'
                ? details.Plot
                : 'Описание скоро появится.'}
            </p>
          )}
        </div>
      </article>
    </Link>
  );
}

export default MovieCard;
