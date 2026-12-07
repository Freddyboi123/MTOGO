import { useState } from 'react';
import { addMenuCategory, addMenuItem, deleteMenuItem, updateMenuItem } from '../../../utils/api';
import useTexts from '../../../language/useTexts';
import Panel from '../../../components/Panel';
import Modal from '../../../components/Modal';
import DataTable from '../../../components/DataTable';
import cx from '../../../utils/cx';
import ui from '../../../styles/shared.module.css';
import styles from '../RestaurantPanel.module.css';

const menuPanelTranslations = {
  da: {
    title: 'Menu & varer',
    add: '+ Tilføj vare',
    addCategory: '+ Tilføj kategori',
    categoryName: 'Kategoriens navn',
    saveCategory: 'Gem kategori',
    category: 'Kategori',
    noCategories: 'Opret en kategori, fx "Pizza" eller "Drikkevarer", før du tilføjer varer.',
    columns: {
      name: 'Vare',
      category: 'Kategori',
      price: 'Pris',
      available: 'Tilgængelig',
      actions: 'Handling'
    },
    available: 'Aktiv',
    unavailable: 'Udsolgt',
    markUnavailable: 'Marker udsolgt',
    markAvailable: 'Gør aktiv',
    edit: 'Rediger',
    name: 'Navn',
    description: 'Beskrivelse',
    price: 'Pris (kr.)',
    saveNew: 'Gem vare',
    saveChanges: 'Gem ændringer',
    cancel: 'Annuller',
    saved: 'er gemt',
    delete: 'Slet',
    deleteTitle: 'Slet',
    deleteMessage: 'Varen fjernes fra menuen og kan ikke gendannes. Tidligere ordrer med varen bliver ikke ændret.',
    deleteConfirm: 'Slet vare',
    deleting: 'Sletter…',
    deleted: 'er slettet',
    categoryCount: 'kategorier',
    itemCount: 'varer'
  },
  en: {
    title: 'Menu & items',
    add: '+ Add item',
    addCategory: '+ Add category',
    categoryName: 'Category name',
    saveCategory: 'Save category',
    category: 'Category',
    noCategories: 'Create a category, e.g. "Pizza" or "Drinks", before you add items.',
    columns: {
      name: 'Item',
      category: 'Category',
      price: 'Price',
      available: 'Available',
      actions: 'Action'
    },
    available: 'Active',
    unavailable: 'Sold out',
    markUnavailable: 'Mark sold out',
    markAvailable: 'Make active',
    edit: 'Edit',
    name: 'Name',
    description: 'Description',
    price: 'Price (kr.)',
    saveNew: 'Save item',
    saveChanges: 'Save changes',
    cancel: 'Cancel',
    saved: 'is saved',
    delete: 'Delete',
    deleteTitle: 'Delete',
    deleteMessage: 'The item is removed from the menu and cannot be restored. Earlier orders with the item are not changed.',
    deleteConfirm: 'Delete item',
    deleting: 'Deleting…',
    deleted: 'is deleted',
    categoryCount: 'categories',
    itemCount: 'items'
  }
};

const emptyForm = { name: '', description: '', price: '', categoryId: '' };

export default function MenuPanel({ restaurantId, categories, onMenuChanged }) {
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState(emptyForm);
  const [addingCategory, setAddingCategory] = useState(false);
  const [categoryName, setCategoryName] = useState('');
  const [error, setError] = useState('');
  const [saved, setSaved] = useState('');
  const [deleting, setDeleting] = useState(null);
  const [working, setWorking] = useState(false);
  const menuPanelTexts = useTexts(menuPanelTranslations);

  const items = categories.flatMap((category) =>
    (category.items ?? []).map((item) => ({ ...item, categoryName: category.name }))
  );

  function closeForm() {
    setEditing(null);
    setForm(emptyForm);
  }

  function openAdd() {
    setError('');
    setSaved('');
    if (editing === 'new') {
      closeForm();
      return;
    }
    setAddingCategory(false);
    setEditing('new');
    setForm({ ...emptyForm, categoryId: categories[0]?.id ?? '' });
  }

  function openAddCategory() {
    setError('');
    setSaved('');
    closeForm();
    setCategoryName('');
    setAddingCategory(!addingCategory);
  }

  async function handleCategorySubmit(event) {
    event.preventDefault();
    setError('');
    setSaved('');
    try {
      const sortOrder = categories.reduce((max, category) => Math.max(max, category.sortOrder ?? 0), 0) + 1;
      await addMenuCategory(restaurantId, { name: categoryName, sortOrder });
      setSaved(`${categoryName} ${menuPanelTexts.saved}`);
      setAddingCategory(false);
      setCategoryName('');
      await onMenuChanged();
    } catch (err) {
      setError(err.message);
    }
  }

  function openEdit(item) {
    setError('');
    setSaved('');
    setAddingCategory(false);
    setEditing(item.id);
    setForm({ name: item.name, description: item.description ?? '', price: String(item.price) });
  }

  function updateField(event) {
    setForm({ ...form, [event.target.name]: event.target.value });
  }

  async function handleSubmit(event) {
    event.preventDefault();
    setError('');
    setSaved('');
    try {
      const { categoryId, ...item } = form;
      if (editing === 'new') {
        await addMenuItem(categoryId, item);
      } else {
        await updateMenuItem(editing, item);
      }
      setSaved(`${form.name} ${menuPanelTexts.saved}`);
      closeForm();
      await onMenuChanged();
    } catch (err) {
      setError(err.message);
    }
  }

  async function toggleAvailable(item) {
    setError('');
    setSaved('');
    try {
      await updateMenuItem(item.id, { available: !item.available });
      setSaved(`${item.name} ${menuPanelTexts.saved}`);
      await onMenuChanged();
    } catch (err) {
      setError(err.message);
    }
  }

  function openDelete(item) {
    setError('');
    setSaved('');
    setDeleting(item);
  }

  async function confirmDelete() {
    setWorking(true);
    try {
      await deleteMenuItem(deleting.id);
      if (editing === deleting.id) closeForm();
      setSaved(`${deleting.name} ${menuPanelTexts.deleted}`);
      await onMenuChanged();
    } catch (err) {
      setError(err.message);
    } finally {
      setWorking(false);
      setDeleting(null);
    }
  }

  const columns = [
    { key: 'name', label: menuPanelTexts.columns.name },
    { key: 'categoryName', label: menuPanelTexts.columns.category },
    { key: 'price', label: menuPanelTexts.columns.price, render: (item) => <span className={styles.nowrap}>{item.price} kr.</span> },
    {
      key: 'available',
      label: menuPanelTexts.columns.available,
      render: (item) => (
        <div className={styles.availability}>
          <span className={styles.status}>{item.available ? menuPanelTexts.available : menuPanelTexts.unavailable}</span>
          <button
            type="button"
            className={cx(ui.btn, ui.btnOutline, ui.btnSmall, styles.toggle)}
            onClick={() => toggleAvailable(item)}
          >
            {item.available ? menuPanelTexts.markUnavailable : menuPanelTexts.markAvailable}
          </button>
        </div>
      )
    },
    {
      key: 'actions',
      label: menuPanelTexts.columns.actions,
      render: (item) => (
        <div className={styles.formActions}>
          <button
            type="button"
            className={cx(ui.btn, ui.btnOutline, ui.btnSmall)}
            onClick={() => openEdit(item)}
          >
            {menuPanelTexts.edit}
          </button>
          <button
            type="button"
            className={cx(ui.btn, ui.btnOutline, ui.btnSmall)}
            onClick={() => openDelete(item)}
          >
            {menuPanelTexts.delete}
          </button>
        </div>
      )
    }
  ];

  return (
    <div className={styles.panelFlat}>
      <Panel
        title={menuPanelTexts.title}
        subtitle={`${categories.length} ${menuPanelTexts.categoryCount} · ${items.length} ${menuPanelTexts.itemCount}`}
        controls={
          <div className={cx(styles.addItem, styles.formActions)}>
            <button
              type="button"
              className={cx(ui.btn, ui.btnOutline, ui.btnSmall)}
              onClick={openAddCategory}
            >
              {menuPanelTexts.addCategory}
            </button>
            <button
              type="button"
              className={cx(ui.btn, ui.btnDark, ui.btnSmall)}
              onClick={openAdd}
              disabled={categories.length === 0}
            >
              {menuPanelTexts.add}
            </button>
          </div>
        }
      >
        {categories.length === 0 && !addingCategory && (
          <p className={cx(ui.fieldHint, styles.menuError)}>{menuPanelTexts.noCategories}</p>
        )}
        {addingCategory && (
          <form onSubmit={handleCategorySubmit} className={cx(ui.stack, styles.menuForm)}>
            <div className={ui.field}>
              <label htmlFor="category-name">{menuPanelTexts.categoryName}</label>
              <input
                id="category-name"
                value={categoryName}
                onChange={(event) => setCategoryName(event.target.value)}
              />
            </div>
            <div className={styles.formActions}>
              <button type="submit" className={cx(ui.btn, ui.btnDark, ui.btnSmall)}>
                {menuPanelTexts.saveCategory}
              </button>
              <button
                type="button"
                className={cx(ui.btn, ui.btnOutline, ui.btnSmall)}
                onClick={() => setAddingCategory(false)}
              >
                {menuPanelTexts.cancel}
              </button>
            </div>
          </form>
        )}
        {editing && (
          <form onSubmit={handleSubmit} className={cx(ui.stack, styles.menuForm)}>
            {editing === 'new' && (
              <div className={ui.field}>
                <label htmlFor="item-category">{menuPanelTexts.category}</label>
                <select id="item-category" name="categoryId" value={form.categoryId} onChange={updateField}>
                  {categories.map((category) => (
                    <option key={category.id} value={category.id}>{category.name}</option>
                  ))}
                </select>
              </div>
            )}
            <div className={ui.field}>
              <label htmlFor="item-name">{menuPanelTexts.name}</label>
              <input id="item-name" name="name" value={form.name} onChange={updateField} />
            </div>
            <div className={ui.field}>
              <label htmlFor="item-description">{menuPanelTexts.description}</label>
              <input id="item-description" name="description" value={form.description} onChange={updateField} />
            </div>
            <div className={ui.field}>
              <label htmlFor="item-price">{menuPanelTexts.price}</label>
              <input id="item-price" name="price" type="number" step="0.01" value={form.price} onChange={updateField} />
            </div>
            <div className={styles.formActions}>
              <button type="submit" className={cx(ui.btn, ui.btnDark, ui.btnSmall)}>
                {editing === 'new' ? menuPanelTexts.saveNew : menuPanelTexts.saveChanges}
              </button>
              <button type="button" className={cx(ui.btn, ui.btnOutline, ui.btnSmall)} onClick={closeForm}>
                {menuPanelTexts.cancel}
              </button>
            </div>
          </form>
        )}
        {error && <p className={cx(ui.fieldHint, styles.menuError)}>{error}</p>}
        {saved && <p className={styles.saved}>{saved}</p>}
        <DataTable
          columns={columns}
          rows={items}
          rowKey="id"
        />
      </Panel>
      <Modal
        open={Boolean(deleting)}
        size="sm"
        title={deleting ? `${menuPanelTexts.deleteTitle} ${deleting.name}?` : ''}
        onClose={() => setDeleting(null)}
        footer={
          <>
            <button type="button" className={cx(ui.btn, ui.btnOutline, ui.btnSmall)} onClick={() => setDeleting(null)}>
              {menuPanelTexts.cancel}
            </button>
            <button
              type="button"
              className={cx(ui.btn, ui.btnPrimary, ui.btnSmall)}
              disabled={working}
              onClick={confirmDelete}
            >
              {working ? menuPanelTexts.deleting : menuPanelTexts.deleteConfirm}
            </button>
          </>
        }
      >
        <p className={styles.confirmText}>{menuPanelTexts.deleteMessage}</p>
      </Modal>
    </div>
  );
}
