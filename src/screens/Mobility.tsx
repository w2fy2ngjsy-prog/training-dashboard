import { PersonStanding } from "lucide-react";
import { TypeIcon } from "../components/icons";

export function Mobility() {
  return (
    <main className="screen">
      <header className="screen-header">
        <h1 className="title">Mobility</h1>
      </header>
      <div className="empty">
        <TypeIcon icon={PersonStanding} />
        <p>Your 12-minute daily routine and prehab arrive in a later update.</p>
      </div>
    </main>
  );
}
