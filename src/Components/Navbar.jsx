import { NavLink } from 'react-router-dom';

function Navbar() {
  return (
    <nav className="navbar" aria-label="Основная навигация">
      <NavLink to="/" end>Главная</NavLink>
      <NavLink to="/search">Поиск фильмов</NavLink>
    </nav>
  );
}

export default Navbar;
