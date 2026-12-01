package app.configs;

import app.enums.DeliveryStatus;
import app.enums.OrderStatus;
import app.enums.PaymentStatus;
import jakarta.persistence.EntityManager;
import jakarta.persistence.EntityManagerFactory;

import java.util.Arrays;
import java.util.List;
import java.util.stream.Collectors;

public final class EnumCheckConstraints {

    private record EnumColumn(String table, String column, Class<? extends Enum<?>> type) {}

    private static final List<EnumColumn> COLUMNS = List.of(
        new EnumColumn("deliveries", "status", DeliveryStatus.class),
        new EnumColumn("orders", "status", OrderStatus.class),
        new EnumColumn("order_status_history", "status", OrderStatus.class),
        new EnumColumn("payments", "status", PaymentStatus.class)
    );

    // ________________________________________________________

    private EnumCheckConstraints() {}

    // ________________________________________________________

    public static void sync(EntityManagerFactory emf) {
        try (EntityManager em = emf.createEntityManager()) {
            em.getTransaction().begin();
            try {
                for (EnumColumn column : COLUMNS) {
                    sync(em, column);
                }
                em.getTransaction().commit();
            } catch (RuntimeException e) {
                if (em.getTransaction().isActive()) em.getTransaction().rollback();
                throw e;
            }
        }
    }

    // ________________________________________________________

    private static void sync(EntityManager em, EnumColumn column) {
        for (Object name : existingChecks(em, column)) {
            em.createNativeQuery("ALTER TABLE " + column.table() + " DROP CONSTRAINT \"" + name + "\"").executeUpdate();
        }

        String values = Arrays.stream(column.type().getEnumConstants())
            .map(value -> "'" + value.name() + "'")
            .collect(Collectors.joining(", "));

        em.createNativeQuery("ALTER TABLE " + column.table()
            + " ADD CONSTRAINT " + column.table() + "_" + column.column() + "_check"
            + " CHECK (" + column.column() + " IN (" + values + "))").executeUpdate();
    }

    // ________________________________________________________

    private static List<?> existingChecks(EntityManager em, EnumColumn column) {
        return em.createNativeQuery("""
                SELECT tc.constraint_name
                FROM information_schema.table_constraints tc
                JOIN information_schema.check_constraints cc
                  ON cc.constraint_schema = tc.constraint_schema AND cc.constraint_name = tc.constraint_name
                WHERE lower(tc.table_name) = :table
                  AND tc.constraint_type = 'CHECK'
                  AND lower(cc.check_clause) LIKE :column
                  AND lower(cc.check_clause) NOT LIKE '%is not null%'
                """)
            .setParameter("table", column.table())
            .setParameter("column", "%" + column.column() + "%")
            .getResultList();
    }
}
