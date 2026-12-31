'use client';

import { useState, type FormEvent } from 'react';
import { useRouter } from 'next/navigation';
import { Search, X } from 'lucide-react';
import { cn } from '@/lib/utils';

export function MindsSearch({
  initialQuery = '',
  placeholder = 'Search discussions, tags and answers...',
  className,
}: {
  initialQuery?: string;
  placeholder?: string;
  className?: string;
}) {
  const router = useRouter();
  const [value, setValue] = useState(initialQuery);

  function go(term: string) {
    const trimmed = term.trim();
    router.push(trimmed ? `/minds?q=${encodeURIComponent(trimmed)}` : '/minds');
  }

  function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    go(value);
  }

  return (
    <form onSubmit={onSubmit} role="search" className={cn('relative w-full', className)}>
      <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500" aria-hidden />
      <input
        type="search"
        value={value}
        onChange={(event) => setValue(event.target.value)}
        placeholder={placeholder}
        aria-label="Search discussions"
        className="input-base pl-10 pr-10"
      />
      {value ? (
        <button
          type="button"
          onClick={() => {
            setValue('');
            go('');
          }}
          aria-label="Clear search"
          className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-500 transition hover:text-slate-200"
        >
          <X className="h-4 w-4" aria-hidden />
        </button>
      ) : null}
    </form>
  );
}
