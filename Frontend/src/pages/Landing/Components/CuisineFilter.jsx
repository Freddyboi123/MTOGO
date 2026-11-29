import RestaurantFilters from '../../../components/RestaurantFilters';
import cx from '../../../utils/cx';
import useTexts from '../../../language/useTexts';
import ui from '../../../styles/shared.module.css';
import styles from '../Landing.module.css';

const landingTexts = {
  da: {
    filter: {
      title: 'Hvad har du lyst til?'
    }
  },
  en: {
    filter: {
      title: 'What do you feel like?'
    }
  }
};

export default function CuisineFilter({ cuisine, onCuisineChange, query, onQueryChange }) {
  const texts = useTexts(landingTexts).filter;

  return (
    <section className={cx(ui.page, styles.section)}>
      <h2 className={styles.sectionTitleSmall}>{texts.title}</h2>
      <RestaurantFilters
        cuisine={cuisine}
        onCuisineChange={onCuisineChange}
        query={query}
        onQueryChange={onQueryChange}
      />
    </section>
  );
}
