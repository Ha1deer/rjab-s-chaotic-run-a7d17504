import { createRoot } from "react-dom/client";
import App from "./App.tsx";
import "./index.css";
// Kick off asset preload as early as possible so the loading screen
// usually shows progress for only a brief moment.
import "./game/preload";

createRoot(document.getElementById("root")!).render(<App />);
