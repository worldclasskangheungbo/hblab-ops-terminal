import { useState, useRef, useEffect } from 'react';
import { useStore } from '../store';
import { STATUS } from '../types';

export function SearchBar() {
  const { searchQuery, searchStatus, searchChannel, setSearch, channels, items } = useStore();
  const [open, setOpen] = useState(false);
  const [localQuery, setLocalQuery] = useState(searchQuery);
  const [results, setResults] = useState<typeof items>([]);
  const ref = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const debounceRef = useRef<ReturnType<typeof setTimeout>>();

  const isActive = searchQuery || searchStatus || searchChannel !== null;

  useEffect(() => {
    function handleClickOutside(e: MouseEvent) {
      if (ref.current && !ref.current.contains(e.target as Node)) {
        setOpen(false);
      }
    }
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  function handleQueryChange(val: string) {
    setLocalQuery(val);
    if (debounceRef.current) clearTimeout(debounceRef.current);
    debounceRef.current = setTimeout(() => {
      setSearch(val, searchStatus, searchChannel);
      if (val.length >= 1) {
        const q = val.toLowerCase();
        const filtered = items.filter(i =>
          i.title.toLowerCase().includes(q) || i.memo?.toLowerCase().includes(q)
        ).slice(0, 8);
        setResults(filtered);
        setOpen(true);
      } else {
        setResults([]);
        if (!searchStatus && searchChannel === null) setOpen(false);
      }
    }, 150);
  }

  function handleStatusFilter(status: string) {
    const newStatus = searchStatus === status ? '' : status;
    setSearch(localQuery, newStatus, searchChannel);
  }

  function handleChannelFilter(chId: number) {
    const newCh = searchChannel === chId ? null : chId;
    setSearch(localQuery, searchStatus, newCh);
  }

  function clearAll() {
    setLocalQuery('');
    setSearch('', '', null);
    setResults([]);
    setOpen(false);
  }

  function openItem(id: string) {
    window.dispatchEvent(new CustomEvent('open-detail', { detail: { id } }));
    setOpen(false);
  }

  return (
    <div className="search-wrap" ref={ref}>
      <div className={`search-bar ${isActive ? 'active' : ''}`}>
        <span className="search-icon">⌕</span>
        <input
          ref={inputRef}
          type="text"
          className="search-input"
          placeholder="SEARCH OPS..."
          value={localQuery}
          onChange={e => handleQueryChange(e.target.value)}
          onFocus={() => {
            if (localQuery || searchStatus || searchChannel !== null) setOpen(true);
          }}
        />
        {isActive && (
          <button className="search-clear" onClick={clearAll}>✕</button>
        )}
        <button
          className={`search-filter-btn ${open ? 'on' : ''}`}
          onClick={() => setOpen(!open)}
        >▾</button>
      </div>

      {open && (
        <div className="search-dropdown">
          <div className="search-section">
            <div className="search-section-label">// STATUS FILTER</div>
            <div className="search-chips">
              {Object.entries(STATUS).map(([key, s]) => (
                <button
                  key={key}
                  className={`search-chip ${searchStatus === key ? 'on' : ''}`}
                  style={{
                    borderColor: searchStatus === key ? s.dot + 'aa' : undefined,
                    color: searchStatus === key ? s.dot : undefined,
                    background: searchStatus === key ? s.dot + '18' : undefined,
                  }}
                  onClick={() => handleStatusFilter(key)}
                >{s.short}</button>
              ))}
            </div>
          </div>

          <div className="search-section">
            <div className="search-section-label">// CHANNEL FILTER</div>
            <div className="search-chips">
              {channels.map(ch => (
                <button
                  key={ch.id}
                  className={`search-chip ${searchChannel === ch.id ? 'on' : ''}`}
                  style={{
                    borderColor: searchChannel === ch.id ? ch.hex + 'aa' : undefined,
                    color: searchChannel === ch.id ? ch.hex : undefined,
                    background: searchChannel === ch.id ? ch.hex + '18' : undefined,
                  }}
                  onClick={() => handleChannelFilter(ch.id)}
                >{ch.name.split('·')[0].trim()}</button>
              ))}
            </div>
          </div>

          {results.length > 0 && (
            <div className="search-section">
              <div className="search-section-label">// RESULTS ({results.length})</div>
              <div className="search-results">
                {results.map(it => {
                  const ch = channels[it.channel] || channels[0];
                  const sm = STATUS[it.status] || STATUS.plan;
                  return (
                    <div key={it.id} className="search-result" onClick={() => openItem(it.id)}>
                      <span className="s-dot" style={{ background: ch.hex }}></span>
                      <span className="sr-title">{it.title}</span>
                      <span className="sr-status" style={{ color: sm.dot }}>{sm.short}</span>
                      <span className="sr-date">{it.date}</span>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
