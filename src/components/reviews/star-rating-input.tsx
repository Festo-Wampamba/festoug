"use client";

import { useId, useState } from "react";
import { Star } from "lucide-react";

interface StarRatingInputProps {
  value: number;
  onChange: (rating: number) => void;
}

export function StarRatingInput({ value, onChange }: StarRatingInputProps) {
  const [hovered, setHovered] = useState(0);
  const ratingGroupId = useId();

  return (
    <fieldset className="flex gap-1" onMouseLeave={() => setHovered(0)}>
      <legend className="sr-only">Rating</legend>
      {[1, 2, 3, 4, 5].map((star) => (
        <label
          key={star}
          onMouseEnter={() => setHovered(star)}
          htmlFor={`${ratingGroupId}-${star}`}
          className="group relative cursor-pointer rounded-md p-0.5 transition-transform hover:scale-110 focus-within:outline-none focus-within:ring-2 focus-within:ring-primary/50"
        >
          <input
            id={`${ratingGroupId}-${star}`}
            type="radio"
            name={ratingGroupId}
            value={star}
            checked={value === star}
            onChange={() => onChange(star)}
            aria-label={`${star} star${star > 1 ? "s" : ""}`}
            className="sr-only"
          />
          <Star
            aria-hidden="true"
            className={`w-7 h-7 transition-colors ${
              star <= (hovered || value)
                ? "text-orange-yellow-crayola fill-orange-yellow-crayola"
                : "text-jet"
            }`}
          />
        </label>
      ))}
    </fieldset>
  );
}
