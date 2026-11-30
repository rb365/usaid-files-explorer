import { useEffect, useState, type ReactNode } from "react";
import { BrowserRouter, Route, Routes } from "react-router-dom";
import { Failure, Loading, Shell } from "./components/shell";
import { connection } from "./lib/db";
import { AboutPage } from "./pages/about";
import { AwardsPage } from "./pages/awards";
import { DocumentPage, DocumentsPage } from "./pages/documents";
import { HomePage } from "./pages/home";
import { NetworkPage } from "./pages/network";
import { NotesPage } from "./pages/notes";
import { RecipientPage, RecipientsPage } from "./pages/recipients";
import { SqlPage } from "./pages/sql";

function Gate({ children }: { children: ReactNode }) {
  const [ready, setReady] = useState(false);
  const [error, setError] = useState<string | null>(null);
  useEffect(() => {
    connection()
      .then(() => setReady(true))
      .catch((cause: unknown) => setError(cause instanceof Error ? cause.message : String(cause)));
  }, []);
  if (error) return <Failure message={error} />;
  if (!ready) return <Loading />;
  return children;
}

export default function App() {
  const basename = import.meta.env.BASE_URL.replace(/\/$/, "");
  return (
    <BrowserRouter basename={basename}>
      <Shell>
        <Gate>
          <Routes>
            <Route path="/" element={<HomePage />} />
            <Route path="/awards" element={<AwardsPage />} />
            <Route path="/recipients" element={<RecipientsPage />} />
            <Route path="/recipients/:id" element={<RecipientPage />} />
            <Route path="/documents" element={<DocumentsPage />} />
            <Route path="/documents/:id" element={<DocumentPage />} />
            <Route path="/network" element={<NetworkPage />} />
            <Route path="/sql" element={<SqlPage />} />
            <Route path="/notes" element={<NotesPage />} />
            <Route path="/about" element={<AboutPage />} />
            <Route path="*" element={<Failure message="That page is not part of this site." />} />
          </Routes>
        </Gate>
      </Shell>
    </BrowserRouter>
  );
}
