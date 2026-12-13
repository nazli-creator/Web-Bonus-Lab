// Shows a loading text or the server's error message.
export default function StatusMessage({ loading, error }) {
  if (loading) return <p className="muted">Loading...</p>;
  if (error) return <p className="error" role="alert">{error}</p>;
  return null;
}
