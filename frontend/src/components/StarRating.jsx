import { Star } from 'lucide-react';

export const StarRating = ({ rating = 0, interactive = false, onChange, size = 'sm' }) => {
  const iconCls = size === 'lg' ? 'h-5 w-5' : 'h-4 w-4';
  return (
    <div className="inline-flex items-center gap-0.5" aria-label={`Rating: ${rating} out of 5`}>
      {[1, 2, 3, 4, 5].map((star) => {
        const filled = star <= Math.round(rating);
        return (
          <button
            key={star}
            type="button"
            disabled={!interactive}
            onClick={() => interactive && onChange?.(star)}
            className={`${interactive ? 'cursor-pointer hover:scale-110 transition' : 'cursor-default'} focus:outline-none`}
          >
            <Star
              className={`${iconCls} ${
                filled ? 'fill-gold text-gold' : 'fill-transparent text-navy/25'
              }`}
            />
          </button>
        );
      })}
    </div>
  );
};
