import { StrictMode } from "react";
import { createRoot } from "react-dom/client";

import BirthdayRoom from "@/components/BirthdayRoom";
import "./styles.css";

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <BirthdayRoom name="Beautiful" />
  </StrictMode>,
);
