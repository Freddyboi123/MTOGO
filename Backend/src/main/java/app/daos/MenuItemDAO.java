package app.daos;

import app.daos.generic.EntityManagerDAO;
import app.entities.MenuItem;
import app.entities.OrderLine;
import jakarta.persistence.EntityManager;

public class MenuItemDAO extends EntityManagerDAO<MenuItem> {

    public MenuItemDAO(EntityManager em) {
        super(em, MenuItem.class);
    }

    // ________________________________________________________

    public void deleteKeepingOrders(MenuItem item) {
        executeQuery(() -> {
            em.createQuery("SELECT l FROM OrderLine l WHERE l.menuItem = :item", OrderLine.class)
                    .setParameter("item", item)
                    .getResultList()
                    .forEach(line -> line.setMenuItem(null));
            MenuItem managed = em.contains(item) ? item : em.merge(item);
            managed.getCategory().removeItem(managed);
            em.remove(managed);
            return null;
        });
    }
}
