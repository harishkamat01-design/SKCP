
package com.skcp.service;

import com.skcp.dto.request.payment.PaymentCreateRequest;
import com.skcp.dto.request.payment.PaymentUpdateRequest;
import com.skcp.dto.response.payment.PaymentResponse;
import com.skcp.dto.response.payment.PaymentSummaryResponse;
import com.skcp.entity.Customer;
import com.skcp.entity.Order;
import com.skcp.entity.Payment;
import com.skcp.entity.PaymentAllocation;
import com.skcp.exception.DuplicateResourceException;
import com.skcp.exception.ResourceNotFoundException;
import com.skcp.mapper.PaymentMapper;
import com.skcp.repository.CustomerRepository;
import com.skcp.repository.OrderItemRepository;
import com.skcp.repository.OrderRepository;
import com.skcp.repository.PaymentAllocationRepository;
import com.skcp.repository.PaymentRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.util.List;
import java.util.stream.Collectors;

@Service
public class PaymentService {

    private static final String ACTIVE = "ACTIVE";
    private static final String INACTIVE = "INACTIVE";

    private final PaymentRepository paymentRepository;
    private final CustomerRepository customerRepository;
    private final PaymentMapper paymentMapper;
    private final PaymentAllocationRepository paymentAllocationRepository;
    private final OrderRepository orderRepository;
    private final OrderItemRepository orderItemRepository;

    public PaymentService(
            PaymentRepository paymentRepository,
            CustomerRepository customerRepository,
            PaymentMapper paymentMapper,
            PaymentAllocationRepository paymentAllocationRepository,
            OrderRepository orderRepository,
            OrderItemRepository orderItemRepository) {
        this.paymentRepository = paymentRepository;
        this.customerRepository = customerRepository;
        this.paymentMapper = paymentMapper;
        this.paymentAllocationRepository = paymentAllocationRepository;
        this.orderRepository = orderRepository;
        this.orderItemRepository = orderItemRepository;
    }

    @Transactional(readOnly = true)
    public List<PaymentSummaryResponse> getAllPayments() {
        return paymentRepository.findAll().stream()
                .filter(payment -> ACTIVE.equals(payment.getRecordStatus()))
                .map(payment -> {
                    PaymentSummaryResponse response = paymentMapper.toSummaryResponse(payment);
                    response.setPaymentStatus(calculatePaymentStatus(payment));
                    return response;
                }).collect(Collectors.toList());
    }

    @Transactional(readOnly = true)
    public PaymentResponse getPaymentById(Integer id) {
        Payment payment = paymentRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Payment not found with ID: " + id));
        if (!ACTIVE.equals(payment.getRecordStatus())) {
            throw new ResourceNotFoundException("Payment not found with ID: " + id);
        }
        PaymentResponse response = paymentMapper.toResponse(payment);
        response.setPaymentStatus(calculatePaymentStatus(payment));
        return response;
    }

    /**
     * Creates a payment and, when orderId is supplied, its initial allocation
     * in the SAME transaction. Any allocation validation/save failure rolls
     * back the payment insert as well.
     */
    @Transactional
    public PaymentResponse createPayment(PaymentCreateRequest request) {
        Customer customer = customerRepository.findById(request.getCustomerId())
                .orElseThrow(() -> new ResourceNotFoundException(
                        "Customer not found with ID: " + request.getCustomerId()));

        Order order = null;
        if (request.getOrderId() != null) {
            order = orderRepository.findByIdForUpdate(request.getOrderId())
                    .orElseThrow(() -> new ResourceNotFoundException(
                            "Order not found with ID: " + request.getOrderId()));
            if (!ACTIVE.equals(order.getRecordStatus())) {
                throw new IllegalArgumentException("Cannot allocate a payment to an inactive order.");
            }
            if (order.getCustomer() == null || !order.getCustomer().getCustomerId().equals(customer.getCustomerId())) {
                throw new IllegalArgumentException("Payment and Order must belong to the same customer.");
            }
            validateOrderOutstanding(order, request.getTotalAmountReceived());
        }

        Payment payment = paymentMapper.toEntity(request, customer);
        payment.setRecordStatus(ACTIVE);
        Payment savedPayment = paymentRepository.saveAndFlush(payment);

        if (order != null) {
            PaymentAllocation allocation = new PaymentAllocation();
            allocation.setPayment(savedPayment);
            allocation.setOrder(order);
            allocation.setAllocatedAmount(request.getTotalAmountReceived());
            allocation.setAllocationDate(request.getPaymentDate());
            allocation.setRemarks(null);
            allocation.setRecordStatus(ACTIVE);
            paymentAllocationRepository.saveAndFlush(allocation);
        }

        PaymentResponse response = paymentMapper.toResponse(savedPayment);
        response.setPaymentStatus(calculatePaymentStatus(savedPayment));
        return response;
    }

    private void validateOrderOutstanding(Order order, BigDecimal requestedAmount) {
        if (requestedAmount == null || requestedAmount.compareTo(BigDecimal.ZERO) <= 0) {
            throw new IllegalArgumentException("Payment amount must be greater than zero.");
        }
        BigDecimal orderTotal = orderItemRepository
                .findByOrderOrderIdAndRecordStatus(order.getOrderId(), ACTIVE)
                .stream()
                .filter(item -> item.getUnitSellingPrice() != null && item.getOrderedQuantity() != null)
                .map(item -> item.getUnitSellingPrice().multiply(BigDecimal.valueOf(item.getOrderedQuantity())))
                .reduce(BigDecimal.ZERO, BigDecimal::add);
        BigDecimal alreadyAllocated = paymentAllocationRepository
                .findByOrderOrderIdAndRecordStatus(order.getOrderId(), ACTIVE)
                .stream()
                .map(PaymentAllocation::getAllocatedAmount)
                .filter(amount -> amount != null)
                .reduce(BigDecimal.ZERO, BigDecimal::add);
        BigDecimal outstanding = orderTotal.subtract(alreadyAllocated);
        if (requestedAmount.compareTo(outstanding) > 0) {
            throw new IllegalArgumentException(
                    "Payment amount ₹" + requestedAmount.toPlainString()
                            + " cannot exceed the order's outstanding amount ₹"
                            + outstanding.max(BigDecimal.ZERO).toPlainString() + ".");
        }
    }

    @Transactional
    public PaymentResponse updatePayment(Integer id, PaymentUpdateRequest request) {
        Payment payment = paymentRepository.findByIdForUpdate(id)
                .orElseThrow(() -> new ResourceNotFoundException("Payment not found with ID: " + id));
        if (!ACTIVE.equals(payment.getRecordStatus())) {
            throw new ResourceNotFoundException("Payment not found with ID: " + id);
        }
        Customer customer = customerRepository.findById(request.getCustomerId())
                .orElseThrow(() -> new ResourceNotFoundException(
                        "Customer not found with ID: " + request.getCustomerId()));
        List<PaymentAllocation> activeAllocations = paymentAllocationRepository
                .findByPaymentPaymentIdAndRecordStatus(id, ACTIVE);

        if (!activeAllocations.isEmpty()) {
            throw new DuplicateResourceException(
                    "Payment cannot be edited because it has active allocations. "
                            + "Resolve the allocations through the controlled correction process first.");
        }
        paymentMapper.updateEntity(payment, request, customer);
        Payment updatedPayment = paymentRepository.save(payment);
        PaymentResponse response = paymentMapper.toResponse(updatedPayment);
        response.setPaymentStatus(calculatePaymentStatus(updatedPayment));
        return response;
    }

    @Transactional
    public void deletePayment(Integer id) {
        Payment payment = paymentRepository.findByIdForUpdate(id)
                .orElseThrow(() -> new ResourceNotFoundException("Payment not found with ID: " + id));
        if (INACTIVE.equals(payment.getRecordStatus())) {
            throw new DuplicateResourceException("Payment is already inactive with ID: " + id);
        }
        List<PaymentAllocation> activeAllocations = paymentAllocationRepository
                .findByPaymentPaymentIdAndRecordStatus(id, ACTIVE);
        if (!activeAllocations.isEmpty()) {
            throw new DuplicateResourceException(
                    "Payment cannot be deleted because it has active allocations. Remove or resolve the allocations first.");
        }
        payment.setRecordStatus(INACTIVE);
        paymentRepository.save(payment);
    }

    private String calculatePaymentStatus(Payment payment) {
        BigDecimal totalReceived = payment.getTotalAmountReceived() == null
                ? BigDecimal.ZERO : payment.getTotalAmountReceived();
        BigDecimal totalAllocated = paymentAllocationRepository
                .findByPaymentPaymentIdAndRecordStatus(payment.getPaymentId(), ACTIVE)
                .stream()
                .map(PaymentAllocation::getAllocatedAmount)
                .filter(amount -> amount != null)
                .reduce(BigDecimal.ZERO, BigDecimal::add);
        if (totalAllocated.compareTo(BigDecimal.ZERO) == 0) return "PENDING";
        if (totalAllocated.compareTo(totalReceived) < 0) return "PARTIALLY_ALLOCATED";
        return "PAID";
    }
}
