/**
 * The product name as a wordmark, set like the other Get2 products
 * (Get2Share, Get2 Studio): one word, wide and heavy, "Get2" in Get2 blue.
 */
export function Wordmark({ className = '' }: { className?: string }) {
  return (
    <span className={`wordmark ${className}`.trim()}>
      <span className="wordmark__get2">Get2</span>Puzzle
    </span>
  );
}
