import { Routes, Route } from "react-router-dom";
import Home from "./pages/Home/Home";

/**
 * Handles the routing of our application.
 *
 * We keep the routing separate from our pages
 * to make the application easier to maintain.
 */
function App() {
  return (
    <Routes>
      <Route path="/" element={<Home />} />
    </Routes>
  );
}

export default App;