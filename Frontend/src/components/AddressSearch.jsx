import { useEffect, useRef, useState } from 'react';
import { MIN_QUERY_LENGTH, searchAddresses } from '../utils/addresses';
import cx from '../utils/cx';
import useTexts from '../language/useTexts';
import styles from './AddressSearch.module.css';

const SEARCH_DELAY_MS = 300;

const filterTexts = {
  da: {
    addressPlaceholder: 'Skriv fx Bytoften 12',
    searching: 'Søger…',
    addressError: 'Adresseforslag kan ikke hentes lige nu.',
    noAddresses: 'Ingen adresser fundet.',
    numberMissing: 'Adressen mangler et husnummer. Skriv husnummeret efter vejnavnet.'
  },
  en: {
    addressPlaceholder: 'Type e.g. Bytoften 12',
    searching: 'Searching…',
    addressError: 'Address suggestions cannot be loaded right now.',
    noAddresses: 'No addresses found.',
    numberMissing: 'The address is missing a street number. Type the number after the street name.'
  }
};

export default function AddressSearch({
  id,
  label,
  ariaLabel,
  placeholder,
  text,
  onTextChange,
  onSelect,
  disabled,
  className
}) {
  const [suggestions, setSuggestions] = useState([]);
  const [searchState, setSearchState] = useState('idle');
  const [open, setOpen] = useState(false);
  const [numberMissing, setNumberMissing] = useState(false);
  const [caret, setCaret] = useState(null);
  const input = useRef(null);
  const texts = useTexts(filterTexts);
  const errorId = `${id}-error`;

  useEffect(() => {
    const trimmed = text.trim();
    if (!open || trimmed.length < MIN_QUERY_LENGTH) {
      setSuggestions([]);
      setSearchState('idle');
      return undefined;
    }

    const controller = new AbortController();
    const timer = setTimeout(() => {
      setSearchState('loading');
      searchAddresses(trimmed, { signal: controller.signal })
        .then((results) => {
          setSuggestions(results);
          setSearchState('done');
        })
        .catch((err) => {
          if (err.name !== 'AbortError') setSearchState('error');
        });
    }, SEARCH_DELAY_MS);

    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [text, open]);

  useEffect(() => {
    if (caret === null || !input.current) return;
    input.current.focus();
    input.current.setSelectionRange(caret, caret);
    setCaret(null);
  }, [caret]);

  function handleChange(event) {
    onTextChange(event.target.value);
    setNumberMissing(false);
    setOpen(true);
  }

  function handleSelect(suggestion) {
    onTextChange(suggestion.label);
    setSuggestions([]);
    setOpen(false);

    if (!suggestion.hasNumber) {
      setNumberMissing(true);
      setCaret(suggestion.streetName.length);
      return;
    }

    setNumberMissing(false);
    onSelect(suggestion);
  }

  const showList = open && text.trim().length >= MIN_QUERY_LENGTH && searchState !== 'idle';

  return (
    <div className={cx(styles.search, className)}>
      {label && <label htmlFor={id}>{label}</label>}
      <input
        id={id}
        ref={input}
        aria-label={label ? undefined : ariaLabel}
        aria-invalid={numberMissing || undefined}
        aria-describedby={numberMissing ? errorId : undefined}
        autoComplete="off"
        placeholder={placeholder ?? texts.addressPlaceholder}
        value={text}
        onChange={handleChange}
        onKeyDown={(event) => event.key === 'Escape' && setOpen(false)}
        disabled={disabled}
      />
      {numberMissing && (
        <p id={errorId} role="alert" className={styles.error}>
          {texts.numberMissing}
        </p>
      )}
      {showList && (
        <ul role="listbox" className={styles.suggestions}>
          {searchState === 'loading' && suggestions.length === 0 && (
            <li className={styles.info}>{texts.searching}</li>
          )}
          {searchState === 'error' && (
            <li className={styles.info}>{texts.addressError}</li>
          )}
          {searchState === 'done' && suggestions.length === 0 && (
            <li className={styles.info}>{texts.noAddresses}</li>
          )}
          {suggestions.map((suggestion) => (
            <li key={suggestion.label} role="presentation">
              <button
                type="button"
                role="option"
                aria-selected="false"
                className={styles.suggestion}
                onClick={() => handleSelect(suggestion)}
              >
                {suggestion.label}
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
