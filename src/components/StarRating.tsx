export function StarRating({ stars }: { stars: number }) {
  return (
    <div className="star-rating">
      {[1, 2, 3].map(i => (
        <span key={i} className={`star ${i <= stars ? 'star-filled' : 'star-empty'}`}>
          {i <= stars ? '★' : '☆'}
        </span>
      ))}
    </div>
  );
}
