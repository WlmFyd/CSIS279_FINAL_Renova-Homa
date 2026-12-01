import { BrowserRouter, useLocation } from "react-router-dom";
import { SessionGate } from "./components/SessionGate";
import { NotFoundPage } from "./pages/NotFound";

export default function App() {
  return (
    <BrowserRouter>
      <ApplicationRoute />
    </BrowserRouter>
  );
}

function ApplicationRoute() {
  const { pathname } = useLocation();
  const isKnownPath =
    pathname === "/" ||
    /^\/(properties|tickets|waitlist|people|support|face)(\/\d+)?\/?$/.test(
      pathname,
    );

  return isKnownPath ? <SessionGate /> : <NotFoundPage />;
}
