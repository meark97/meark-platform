export function Toast({ message }: { message: string | null }) {
  if (!message) return null;
  return (
    <p className="bl-toast" role="status">
      {message}
    </p>
  );
}
