import "./ParallaxHeader.css";

export function ParallaxHeader() {
  return (
    <section className="parallax-header">
      <div className="parallax-overlay">
        <h1 className="parallax-title">Cryptonite</h1>
        <p className="parallax-subtitle">
          Track your favorite cryptocurrencies, live prices, and simple AI
          insights.
        </p>
      </div>
    </section>
  );
}
