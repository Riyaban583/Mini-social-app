export default function FeedSkeleton({ count = 3 }) {
  return (
    <>
      {Array.from({ length: count }).map((_, idx) => (
        <div key={idx} className="card skeleton-card" aria-hidden="true">
          <div className="skeleton-row">
            <div className="skeleton skeleton-circle" />
            <div style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: 6 }}>
              <div className="skeleton" style={{ height: 14, width: '34%' }} />
              <div className="skeleton" style={{ height: 11, width: '20%' }} />
            </div>
          </div>
          <div className="skeleton" style={{ height: 13, width: '92%' }} />
          <div className="skeleton" style={{ height: 13, width: '68%' }} />
          <div className="skeleton" style={{ height: 180, width: '100%', borderRadius: 12 }} />
        </div>
      ))}
    </>
  );
}
