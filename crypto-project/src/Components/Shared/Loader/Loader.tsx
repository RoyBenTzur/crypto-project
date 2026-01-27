import "./Loader.css";

export function Loader() {
  return (
    <div className="loader">
      <div className="loader-spinner" />
      <span className="loader-text">Loading...</span>
    </div>
  );
}
