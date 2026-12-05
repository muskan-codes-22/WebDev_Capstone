export default function SkeletonCard({ count = 4 }) {
  return (
    <div className="events-grid">
      {Array.from({ length: count }).map((_, index) => (
        <div key={index} className="card skeleton-card">
          <div className="skeleton-img skeleton-pulse" />
          <div className="skeleton-body">
            <div className="skeleton-line short skeleton-pulse" />
            <div className="skeleton-line title skeleton-pulse" />
            <div className="skeleton-line medium skeleton-pulse" />
            <div className="skeleton-line short skeleton-pulse" />
          </div>
        </div>
      ))}
    </div>
  );
}
