function SkeletonLoader({ rows = 4, height = 18 }) {
  const items = Array.from({ length: rows }, (_, index) => index);

  return (
    <div className="d-flex flex-column gap-2" aria-hidden="true">
      {items.map((idx) => (
        <span
          key={idx}
          className="skeleton-box w-100"
          style={{ height: `${height}px` }}
        ></span>
      ))}
    </div>
  );
}

export default SkeletonLoader;
