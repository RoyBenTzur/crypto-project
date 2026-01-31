import "./About.css";
import RoyBenTzur from "../../../../../crypto-project/images/Portrait - Roy/Roy Ben-Tzur.jpg";


function About() {
  return (
    <div className="about-page">
      <h2>About Cryptonite</h2>

      <div className="about-layout">
        <div className="about-text">
          <p>
            Cryptonite is a single-page React application that lets you follow
            your favorite cryptocurrencies, view simple live reports, and get a
            lightweight AI-based recommendation for selected coins.
          </p>
          <p>
            The project is built with HTML, CSS, React, TypeScript, Redux Toolkit, and
            data from the CoinGecko and CryptoCompare public APIs.<br></br>
            AI recommendations are generated using the OpenAI Chat Completions
            API. <br></br>
            important note: Before buying any coin, do your own research ! 
          </p>

          <h3>Developer</h3>
          <p>
            Name: <strong>Roy Ben-Tzur</strong>
            <br />
          </p>
        </div>

        <div className="about-image-wrapper">
          <img src={RoyBenTzur} alt="Roy Ben-Tzur" className="about-image"
          />
        </div>
      </div>
    </div>
  );
}

export default About;
