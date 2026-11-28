import useTexts from '../../../language/useTexts';
import StatCard from '../../../components/StatCard';
import dash from '../../../components/DashboardLayout.module.css';

const restaurantPanelTranslations = {
  da: {
    items: 'Varer på menuen',
    itemsNote: 'Alle varer i dine kategorier',
    unavailable: 'Udsolgte varer',
    unavailableNote: 'Kan ikke bestilles lige nu',
    categories: 'Kategorier',
    categoriesNote: 'På din menu'
  },
  en: {
    items: 'Items on the menu',
    itemsNote: 'All items in your categories',
    unavailable: 'Sold out items',
    unavailableNote: 'Cannot be ordered right now',
    categories: 'Categories',
    categoriesNote: 'On your menu'
  }
};

export default function PanelStats({ categories }) {
  const restaurantPanelTexts = useTexts(restaurantPanelTranslations);
  const items = categories.flatMap((category) => category.items ?? []);
  const unavailable = items.filter((item) => !item.available).length;

  return (
    <div className={dash.statGrid}>
      <StatCard label={restaurantPanelTexts.items} value={items.length} note={restaurantPanelTexts.itemsNote} />
      <StatCard
        label={restaurantPanelTexts.unavailable}
        value={unavailable}
        note={restaurantPanelTexts.unavailableNote}
      />
      <StatCard
        label={restaurantPanelTexts.categories}
        value={categories.length}
        note={restaurantPanelTexts.categoriesNote}
      />
    </div>
  );
}
