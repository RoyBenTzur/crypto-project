import "./App.css";
import { BrowserRouter, Route, Routes } from "react-router-dom";
import { Provider } from "react-redux";
import { store } from "./store";

import { Navbar } from "./Components/Layout/Navbar/Navbar";

// Default imports (NO curly braces)
import Home from "./Components/Pages/Home/Home";
import Reports from "./Components/Pages/Reports/Reports";
import AiRecommendation from "./Components/Pages/AiRecommendation/AiRecommendation";
import About from "./Components/Pages/About/About";

function App() {
  return (
    <Provider store={store}>
      <BrowserRouter>
        <div className="app-root">
          <Navbar />
          <main className="app-content">
            <Routes>
              <Route path="/" element={<Home />} />
              <Route path="/reports" element={<Reports />} />
              <Route path="/ai" element={<AiRecommendation />} />
              <Route path="/about" element={<About />} />
            </Routes>
          </main>
        </div>
      </BrowserRouter>
    </Provider>
  );
}

export default App;
