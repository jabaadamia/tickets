package ge.ticketebi.ticketebi_backend.repositories;

import ge.ticketebi.ticketebi_backend.domain.entities.OrderEntity;
import ge.ticketebi.ticketebi_backend.domain.entities.OrderStatus;
import ge.ticketebi.ticketebi_backend.domain.entities.User;
import jakarta.persistence.LockModeType;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Optional;

public interface OrderRepository extends JpaRepository<OrderEntity, Long> {
    Optional<OrderEntity> findByOrderNumber(String orderNumber);

    @EntityGraph(attributePaths = {
            "orderItems",
            "orderItems.ticketType",
            "orderItems.ticketType.event",
            "orderItems.ticketType.event.location"
    })
    List<OrderEntity> findByUserOrderByCreatedAtDesc(User user);

    @EntityGraph(attributePaths = {
            "orderItems",
            "orderItems.ticketType",
            "orderItems.ticketType.event",
            "orderItems.ticketType.event.location"
    })
    Optional<OrderEntity> findByIdAndUser(Long id, User user);

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("select o from OrderEntity o where o.id = :id and o.user = :user")
    Optional<OrderEntity> findByIdAndUserForUpdate(@Param("id") Long id, @Param("user") User user);

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("select o from OrderEntity o where o.id = :id")
    Optional<OrderEntity> findByIdForUpdate(@Param("id") Long id);

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("select o from OrderEntity o where o.externalSessionId = :sessionId")
    Optional<OrderEntity> findByExternalSessionIdForUpdate(@Param("sessionId") String sessionId);

    @Query("""
           select o from OrderEntity o
           left join fetch o.orderItems oi
           left join fetch oi.ticketType
           where o.id = :id
           """)
    Optional<OrderEntity> findByIdWithTickets(@Param("id") Long id);

    @EntityGraph(attributePaths = {
            "orderItems",
            "orderItems.ticketType"
    })
    List<OrderEntity> findByStatusAndExpiresAtBefore(OrderStatus status, LocalDateTime now);

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("select o from OrderEntity o where o.status = :status and o.expiresAt < :now order by o.id asc")
    List<OrderEntity> findByStatusAndExpiresAtBeforeForUpdate(
            @Param("status") OrderStatus status,
            @Param("now") LocalDateTime now
    );

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("select o from OrderEntity o where o.status in :statuses and o.expiresAt < :now order by o.id asc")
    List<OrderEntity> findByStatusInAndExpiresAtBeforeForUpdate(
            @Param("statuses") List<OrderStatus> statuses,
            @Param("now") LocalDateTime now
    );

    List<OrderEntity> findByUserAndStatus(User user, OrderStatus status);

    boolean existsByUserAndStatusIn(User user, List<OrderStatus> statuses);
}
