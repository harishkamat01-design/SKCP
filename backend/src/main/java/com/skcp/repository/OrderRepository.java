package com.skcp.repository;
import com.skcp.entity.Order;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;
import java.util.List;

//import com.skcp.entity.Order;
import jakarta.persistence.LockModeType;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import java.util.Optional;


@Repository
public interface OrderRepository extends JpaRepository<Order, Integer> {

    // Get all Orders by Record Status
    List<Order> findByRecordStatus(String recordStatus);

    // Find Order by ID and Record Status
    Order findByOrderIdAndRecordStatus(
            Integer orderId,
            String recordStatus
    );

        /**
     * Retrieves an order while locking its database row for writing.
     *
     * Call this method inside a transaction before checking or changing
     * payment allocations for the order.
     */
    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("SELECT o FROM Order o WHERE o.orderId = :orderId")
    Optional<Order> findByIdForUpdate(
            @Param("orderId") Integer orderId
    );
}



/*

Why these two methods?

They support our two separate concepts:

recordStatus → ACTIVE / INACTIVE → soft delete

orderStatus → PENDING / PARTIAL / COMPLETED / CANCELLED → business lifecycle

For example:
Order ID = 10
recordStatus = INACTIVE
orderStatus  = PENDING

That means:

The order was cancelled/deleted from the active records, 
but its business status remains PENDING in the historical record.
*/