package com.skcp.repository;

import com.skcp.entity.PaymentAllocation;
import jakarta.persistence.LockModeType;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

@Repository
public interface PaymentAllocationRepository
        extends JpaRepository<PaymentAllocation, Integer> {

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("SELECT pa FROM PaymentAllocation pa WHERE pa.paymentAllocationId = :id")
    Optional<PaymentAllocation> findByIdForUpdate(
            @Param("id") Integer id
    );

    // Get all PaymentAllocations for an Order by Record Status
    List<PaymentAllocation> findByOrderOrderIdAndRecordStatus(
            Integer orderId,
            String recordStatus
    );

    // Get all PaymentAllocations for a Payment by Record Status
    List<PaymentAllocation> findByPaymentPaymentIdAndRecordStatus(
            Integer paymentId,
            String recordStatus
    );
}