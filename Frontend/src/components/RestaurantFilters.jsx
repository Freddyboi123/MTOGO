import useLanguage from '../language/useLanguage';
import { pickTexts } from '../language/languages';
import styles from './RestaurantFilters.module.css';

// The categories a restaurant can have. The value is what the backend stores and filters on.
export const cuisines = [
  { value: 'PIZZA', label: 'Pizza', labelEn: 'Pizza' },
  { value: 'BURGER', label: 'Burger', labelEn: 'Burger' },
  { value: 'SUSHI', label: 'Sushi', labelEn: 'Sushi' },
  { value: 'ASIATISK', label: 'Asiatisk', labelEn: 'Asian' },
  { value: 'GROENT', label: 'Grønt & sundt', labelEn: 'Green & healthy' },
  { value: 'ITALIENSK', label: 'Italiensk', labelEn: 'Italian' },
  { value: 'INDISK', label: 'Indisk', labelEn: 'Indian' }
];

export function cuisineLabel(value, language = 'da') {
  const cuisine = cuisines.find((item) => item.value === value);
  if (!cuisine) return '';
  return language === 'en' ? cuisine.labelEn : cuisine.label;
}

const filterTexts = {
  da: {
    all: 'Alle køkkener',
    search: 'Søg efter restaurant'
  },
  en: {
    all: 'All cuisines',
    search: 'Search for a restaurant'
  }
};

export default function RestaurantFilters({ cuisine, onCuisineChange, query, onQueryChange }) {
  const { language } = useLanguage();
  const texts = pickTexts(filterTexts, language);

  return (
    <div>
      <div className={styles.chips}>
        <button
          type="button"
          className={cuisine === '' ? styles.chipActive : styles.chip}
          onClick={() => onCuisineChange('')}
        >
          {texts.all}
        </button>
        {cuisines.map((item) => (
          <button
            key={item.value}
            type="button"
            className={cuisine === item.value ? styles.chipActive : styles.chip}
            onClick={() => onCuisineChange(item.value)}
          >
            {cuisineLabel(item.value, language)}
          </button>
        ))}
      </div>

      <input
        type="search"
        className={styles.search}
        placeholder={texts.search}
        value={query}
        onChange={(event) => onQueryChange(event.target.value)}
      />
    </div>
  );
}
