import "./Navbar.css";
import { NavLink, useNavigate } from "react-router-dom";
import { useState, type ChangeEvent, type FormEvent } from "react";
import { setSearchText, useAppDispatch } from "../../../store";

export function Navbar() {
  const dispatch = useAppDispatch();
  const navigate = useNavigate();
  const [value, setValue] = useState("");

  function handleChange(event: ChangeEvent<HTMLInputElement>) {
    const text = event.target.value;
    setValue(text);
    dispatch(setSearchText(text));
  }

  function handleSubmit(event: FormEvent) {
    event.preventDefault();
    navigate("/");
  }

  return (
    <header className="navbar">
      <div className="navbar-inner">
        <div className="navbar-brand" onClick={() => navigate("/")}>
          <span className="navbar-logo">₿</span>
          <span className="navbar-title">Cryptonite</span>
        </div>

        <nav className="navbar-links">
          <NavLink to="/" className="navbar-link">
            Home
          </NavLink>
          <NavLink to="/reports" className="navbar-link">
            Reports
          </NavLink>
          <NavLink to="/ai" className="navbar-link">
            AI Recommendation
          </NavLink>
          <NavLink to="/about" className="navbar-link">
            About
          </NavLink>
        </nav>

        <form className="navbar-search" onSubmit={handleSubmit}>
          <input
            type="text"
            placeholder="Search by name or symbol..."
            value={value}
            onChange={handleChange}
          />
        </form>
      </div>
    </header>
  );
}
