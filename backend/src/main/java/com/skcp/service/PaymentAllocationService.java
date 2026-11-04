package com.skcp.service;

import com.skcp.dto.request.paymentallocation.PaymentAllocationCreateRequest;
import com.skcp.dto.request.paymentallocation.PaymentAllocationUpdateRequest;
import com.skcp.dto.response.paymentallocation.PaymentAllocationResponse;
import com.skcp.dto.response.paymentallocation.PaymentAllocationSummaryResponse;
import com.skcp.entity.Order;
import com.skcp.entity.Payment;
import com.skcp.entity.PaymentAllocation;
import com.skcp.exception.DuplicateResourceException;
import com.skcp.exception.ResourceNotFoundException;
import com.skcp.mapper.PaymentAllocationMapper;
import com.skcp.repository.OrderItemRepository;
import com.skcp.repository.OrderRepository;
import com.skcp.repository.PaymentAllocationRepository;
import com.skcp.repository.PaymentRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.util.Comparator;
import java.util.List;
import java.util.Objects;
import java.util.stream.Collectors;

@Service
public class PaymentAllocationService {

    private static final String ACTIVE = "ACTIVE";
    private static final String INACTIVE = "INACTIVE";

    private final PaymentAllocationRepository paymentAllocationRepository;
    private final PaymentRepository paymentRepository;
    private final OrderRepository orderRepository;
    private final OrderItemRepository orderItemRepository;
    private final PaymentAllocationMapper paymentAllocationMapper;

    public PaymentAllocationService(
            PaymentAllocationRepository paymentAllocationRepository,
            PaymentRepository paymentRepository,
            OrderRepository orderRepository,
            OrderItemRepository orderItemRepository,
            PaymentAllocationMapper paymentAllocationMapper) {

        this.paymentAllocationRepository = paymentAllocationRepository;
        this.paymentRepository = paymentRepository;
        this.orderRepository = orderRepository;
        this.orderItemRepository = orderItemRepository;
        this.paymentAllocationMapper = paymentAllocationMapper;
    }

    @Transactional
    public PaymentAllocationResponse createPaymentAllocation(
            PaymentAllocationCreateRequest request) {

        Integer paymentId = request.getPaymentId();
        Integer orderId = request.getOrderId();

        // Lock the order before checking its outstanding balance.
        Order order = orderRepository.findByIdForUpdate(orderId)
                .orElseThrow(() -> new ResourceNotFoundException(
                        "Order not found with ID: " + orderId));

        Payment payment = paymentRepository.findByIdForUpdate(paymentId)
                .orElseThrow(() -> new ResourceNotFoundException(
                        "Payment not found with ID: " + paymentId));

        validateActivePayment(payment);
        validateActiveOrder(order);
        validateSameCustomer(payment, order);

        PaymentAllocation allocation =
                paymentAllocationMapper.toEntity(request);

        BigDecimal amount = allocation.getAllocatedAmount();
        validateAllocationAmount(amount);

        validatePaymentBalance(payment, amount, null);
        validateOrderBalance(order, amount, null);

        allocation.setPayment(payment);
        allocation.setOrder(order);
        allocation.setRecordStatus(ACTIVE);

        PaymentAllocation savedAllocation =
                paymentAllocationRepository.save(allocation);

        return paymentAllocationMapper.toResponse(savedAllocation);
    }

    @Transactional(readOnly = true)
    public List<PaymentAllocationSummaryResponse>
    getAllPaymentAllocations() {

        return paymentAllocationRepository.findAll()
                .stream()
                .filter(allocation ->
                        ACTIVE.equals(allocation.getRecordStatus()))
                .map(paymentAllocationMapper::toSummaryResponse)
                .collect(Collectors.toList());
    }

    @Transactional(readOnly = true)
    public PaymentAllocationResponse getPaymentAllocationById(
            Integer paymentAllocationId) {

        PaymentAllocation allocation =
                paymentAllocationRepository.findById(paymentAllocationId)
                        .orElseThrow(() -> new ResourceNotFoundException(
                                "Payment Allocation not found with ID: "
                                        + paymentAllocationId));

        if (!ACTIVE.equals(allocation.getRecordStatus())) {
            throw new ResourceNotFoundException(
                    "Payment Allocation not found with ID: "
                            + paymentAllocationId);
        }

        return paymentAllocationMapper.toResponse(allocation);
    }

    @Transactional
    public PaymentAllocationResponse updatePaymentAllocation(
            Integer paymentAllocationId,
            PaymentAllocationUpdateRequest request) {

        // Lock the allocation before reading its current state.
        PaymentAllocation existing =
                paymentAllocationRepository.findByIdForUpdate(paymentAllocationId)
                        .orElseThrow(() -> new ResourceNotFoundException(
                                "Payment Allocation not found with ID: "
                                        + paymentAllocationId));

        if (!ACTIVE.equals(existing.getRecordStatus())) {
            throw new ResourceNotFoundException(
                    "Payment Allocation not found with ID: "
                            + paymentAllocationId);
        }

        Integer requestedPaymentId = request.getPaymentId();
        Integer requestedOrderId = request.getOrderId();
        Integer existingOrderId = existing.getOrder().getOrderId();

        // Lock affected orders in ascending ID order to reduce deadlock risk.
        List<Integer> orderIds = List.of(
                        existingOrderId,
                        requestedOrderId)
                .stream()
                .distinct()
                .sorted(Comparator.naturalOrder())
                .collect(Collectors.toList());

        Order targetOrder = null;

        for (Integer orderId : orderIds) {
            Order lockedOrder = orderRepository.findByIdForUpdate(orderId)
                    .orElseThrow(() -> new ResourceNotFoundException(
                            "Order not found with ID: " + orderId));

            if (Objects.equals(orderId, requestedOrderId)) {
                targetOrder = lockedOrder;
            }
        }

        if (targetOrder == null) {
            throw new ResourceNotFoundException(
                    "Order not found with ID: " + requestedOrderId);
        }

        Integer existingPaymentId = existing.getPayment().getPaymentId();

        // Lock affected payments in ascending ID order to reduce deadlock risk.
        List<Integer> paymentIds = List.of(
                        existingPaymentId,
                        requestedPaymentId)
                .stream()
                .distinct()
                .sorted(Comparator.naturalOrder())
                .collect(Collectors.toList());

        Payment payment = null;

        for (Integer paymentId : paymentIds) {
            Payment lockedPayment = paymentRepository.findByIdForUpdate(paymentId)
                    .orElseThrow(() -> new ResourceNotFoundException(
                            "Payment not found with ID: " + paymentId));

            if (Objects.equals(paymentId, requestedPaymentId)) {
                payment = lockedPayment;
            }
        }

        if (payment == null) {
            throw new ResourceNotFoundException(
                    "Payment not found with ID: " + requestedPaymentId);
        }

        validateActivePayment(payment);
        validateActiveOrder(targetOrder);
        validateSameCustomer(payment, targetOrder);

        BigDecimal requestedAmount = request.getAllocatedAmount();
        validateAllocationAmount(requestedAmount);

        Integer excludedPaymentAllocationId =
                Objects.equals(
                        existing.getPayment().getPaymentId(),
                        requestedPaymentId)
                        ? paymentAllocationId
                        : null;

        validatePaymentBalance(
                payment,
                requestedAmount,
                excludedPaymentAllocationId);

        Integer excludedOrderAllocationId =
                Objects.equals(existingOrderId, requestedOrderId)
                        ? paymentAllocationId
                        : null;

        validateOrderBalance(
                targetOrder,
                requestedAmount,
                excludedOrderAllocationId);

        // Use the update mapper for the update DTO.
        paymentAllocationMapper.updateEntity(request, existing);

        existing.setPayment(payment);
        existing.setOrder(targetOrder);

        PaymentAllocation savedAllocation =
                paymentAllocationRepository.save(existing);

        return paymentAllocationMapper.toResponse(savedAllocation);
    }

    @Transactional
    public void deletePaymentAllocation(Integer paymentAllocationId) {

        // Lock the allocation before reading its current state.
        PaymentAllocation allocation =
                paymentAllocationRepository.findByIdForUpdate(paymentAllocationId)
                        .orElseThrow(() -> new ResourceNotFoundException(
                                "Payment Allocation not found with ID: "
                                        + paymentAllocationId));

        if (INACTIVE.equals(allocation.getRecordStatus())) {
            throw new DuplicateResourceException(
                    "Payment Allocation is already inactive.");
        }

        if (!ACTIVE.equals(allocation.getRecordStatus())) {
            throw new ResourceNotFoundException(
                    "Payment Allocation not found with ID: "
                            + paymentAllocationId);
        }

        Integer orderId = allocation.getOrder().getOrderId();
        Integer paymentId = allocation.getPayment().getPaymentId();

        // Lock the order first, then the payment, consistent with allocation creation.
        orderRepository.findByIdForUpdate(orderId)
                .orElseThrow(() -> new ResourceNotFoundException(
                        "Order not found with ID: " + orderId));

        paymentRepository.findByIdForUpdate(paymentId)
                .orElseThrow(() -> new ResourceNotFoundException(
                        "Payment not found with ID: " + paymentId));

        allocation.setRecordStatus(INACTIVE);
        paymentAllocationRepository.save(allocation);
    }

    private void validatePaymentBalance(
            Payment payment,
            BigDecimal requestedAmount,
            Integer excludedAllocationId) {

        Integer paymentId = payment.getPaymentId();

        BigDecimal paymentAmount = payment.getTotalAmountReceived();
        if (paymentAmount == null) {
            paymentAmount = BigDecimal.ZERO;
        }

        BigDecimal alreadyAllocated =
                getActiveAllocatedAmountForPayment(
                        paymentId, excludedAllocationId);

        BigDecimal available =
                paymentAmount.subtract(alreadyAllocated);

        if (requestedAmount.compareTo(available) > 0) {
            throw new IllegalArgumentException(
                    "Allocation exceeds the remaining unallocated "
                            + "amount of this payment. Available: "
                            + available);
        }
    }

    private void validateOrderBalance(
            Order order,
            BigDecimal requestedAmount,
            Integer excludedAllocationId) {

        // Calculate the order total from its active order items.
        BigDecimal orderTotal = orderItemRepository
                .findByOrderOrderIdAndRecordStatus(
                        order.getOrderId(), ACTIVE)
                .stream()
                .filter(item -> item.getUnitSellingPrice() != null
                        && item.getOrderedQuantity() != null)
                .map(item -> item.getUnitSellingPrice().multiply(
                        BigDecimal.valueOf(item.getOrderedQuantity())))
                .reduce(BigDecimal.ZERO, BigDecimal::add);

        BigDecimal alreadyAllocated =
                getActiveAllocatedAmountForOrder(
                        order.getOrderId(), excludedAllocationId);

        BigDecimal outstanding =
                orderTotal.subtract(alreadyAllocated);

        if (outstanding.signum() < 0) {
            outstanding = BigDecimal.ZERO;
        }

        if (requestedAmount.compareTo(outstanding) > 0) {
            throw new IllegalArgumentException(
                    "Allocation exceeds the order's outstanding balance. "
                            + "Outstanding balance: " + outstanding);
        }
    }

    private BigDecimal getActiveAllocatedAmountForPayment(
            Integer paymentId,
            Integer excludedAllocationId) {

        return paymentAllocationRepository
                .findByPaymentPaymentIdAndRecordStatus(paymentId, ACTIVE)
                .stream()
                .filter(allocation ->
                        excludedAllocationId == null
                                || !Objects.equals(
                                        allocation.getPaymentAllocationId(),
                                        excludedAllocationId))
                .map(PaymentAllocation::getAllocatedAmount)
                .filter(Objects::nonNull)
                .reduce(BigDecimal.ZERO, BigDecimal::add);
    }

    private BigDecimal getActiveAllocatedAmountForOrder(
            Integer orderId,
            Integer excludedAllocationId) {

        return paymentAllocationRepository
                .findByOrderOrderIdAndRecordStatus(orderId, ACTIVE)
                .stream()
                .filter(allocation ->
                        excludedAllocationId == null
                                || !Objects.equals(
                                        allocation.getPaymentAllocationId(),
                                        excludedAllocationId))
                .map(PaymentAllocation::getAllocatedAmount)
                .filter(Objects::nonNull)
                .reduce(BigDecimal.ZERO, BigDecimal::add);
    }

    private void validateSameCustomer(Payment payment, Order order) {

        if (payment.getCustomer() == null
                || order.getCustomer() == null
                || !Objects.equals(
                        payment.getCustomer().getCustomerId(),
                        order.getCustomer().getCustomerId())) {

            throw new IllegalArgumentException(
                    "Payment and Order must belong to the same customer.");
        }
    }

    private void validateAllocationAmount(BigDecimal amount) {

        if (amount == null || amount.compareTo(BigDecimal.ZERO) <= 0) {
            throw new IllegalArgumentException(
                    "Allocated amount must be greater than zero.");
        }
    }

    private void validateActivePayment(Payment payment) {

        if (!ACTIVE.equals(payment.getRecordStatus())) {
            throw new IllegalArgumentException(
                    "Cannot allocate an inactive payment.");
        }
    }

    private void validateActiveOrder(Order order) {

        if (!ACTIVE.equals(order.getRecordStatus())) {
            throw new IllegalArgumentException(
                    "Cannot allocate a payment to an inactive order.");
        }
    }
}