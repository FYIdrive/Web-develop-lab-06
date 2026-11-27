import { Link } from 'react-router-dom';

function HomePage() {
  return (
    <main className="home-page">
      <h1>Поиск фильмов</h1>
      <p>Найдите фильм в базе OMDb и откройте подробную информацию о нем.</p>
      <Link className="primary-link" to="/search">Перейти к поиску</Link>
    </main>
  );
}

export default HomePage;
