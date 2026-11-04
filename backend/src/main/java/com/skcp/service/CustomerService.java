package com.skcp.service;

import com.skcp.dto.request.customer.CustomerCreateRequest;
import com.skcp.dto.request.customer.CustomerUpdateRequest;
import com.skcp.dto.response.customer.CustomerResponse;
import com.skcp.dto.response.customer.CustomerSummaryResponse;
import com.skcp.entity.Customer;
import com.skcp.exception.DuplicateResourceException;
import com.skcp.exception.ResourceNotFoundException;
import com.skcp.mapper.CustomerMapper;
import com.skcp.repository.CustomerRepository;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Service;

import java.util.List;

@Service
public class CustomerService
{
    private static final Logger logger =
            LoggerFactory.getLogger(CustomerService.class);

    private final CustomerRepository customerRepository;
    private final CustomerMapper customerMapper;

    public CustomerService(
            CustomerRepository customerRepository,
            CustomerMapper customerMapper)
    {
        this.customerRepository = customerRepository;
        this.customerMapper = customerMapper;
    }

    // ============================================================
    // GET ALL ACTIVE CUSTOMERS
    // ============================================================

    public List<CustomerSummaryResponse> getAllCustomers()
    {
        return customerRepository.findByStatus("ACTIVE")
                .stream()
                .map(customerMapper::toSummaryResponse)
                .toList();
    }

    // ============================================================
    // GET CUSTOMER BY ID
    // ============================================================

    public CustomerResponse getCustomerById(Integer id)
    {
        Customer customer =
                customerRepository.findById(id)
                        .orElseThrow(() ->
                                new ResourceNotFoundException(
                                        "Customer not found with id: " + id
                                )
                        );

        return customerMapper.toResponse(customer);
    }

    // ============================================================
    // CREATE CUSTOMER
    // ============================================================

    public CustomerResponse createCustomer(
        CustomerCreateRequest request)
{
        logger.info(
                "Creating new customer: {}",
                request.getCustomerName()
        );

        if (customerRepository.existsByMobileNumberAndStatus(
                request.getMobileNumber(),
                "ACTIVE"))
        {
                throw new DuplicateResourceException(
                        "Customer with mobile number "
                                + request.getMobileNumber()
                                + " already exists"
                );
        }

        Customer customer =
                customerMapper.toEntity(request);

        customer.setStatus("ACTIVE");

        Customer savedCustomer =
                customerRepository.save(customer);

        return customerMapper.toResponse(savedCustomer);
}

    // ============================================================
    // UPDATE CUSTOMER
    // ============================================================

    public CustomerResponse updateCustomer(
            Integer id,
            CustomerUpdateRequest request)
    {
        Customer existingCustomer =
        customerRepository.findById(id)
                .orElseThrow(() ->
                        new ResourceNotFoundException(
                                "Customer not found with id: " + id
                        )
                );

                if (customerRepository.existsByMobileNumberAndStatusAndCustomerIdNot(
                        request.getMobileNumber(),
                        "ACTIVE",
                        id))
                {
                throw new DuplicateResourceException(
                        "Customer with mobile number "
                                + request.getMobileNumber()
                                + " already exists"
                );
                }

                customerMapper.updateEntity(
                        request,
                        existingCustomer
                );

        Customer updatedCustomer =
                customerRepository.save(existingCustomer);

        return customerMapper.toResponse(updatedCustomer);
    }

    // ============================================================
    // DELETE / SOFT DELETE CUSTOMER
    // ============================================================
    //
    // ACTIVE → INACTIVE
    //
    // No physical DELETE occurs.
    //
    // Valid ACTIVE ID:
    //     200 OK
    //
    // Already INACTIVE:
    //     409 CONFLICT
    //
    // Invalid ID:
    //     404 NOT FOUND
    //
    // ============================================================

    public void deleteCustomer(Integer id)
    {
        // --------------------------------------------------------
        // Check whether ID exists at all
        // --------------------------------------------------------

        Customer customer =
                customerRepository.findById(id)
                        .orElseThrow(() ->
                                new ResourceNotFoundException(
                                        "Customer not found with id: " + id
                                )
                        );

        // --------------------------------------------------------
        // Already INACTIVE
        // --------------------------------------------------------

        if ("INACTIVE".equals(customer.getStatus()))
        {
            throw new DuplicateResourceException(
                    "Customer already deleted with id: " + id
            );
        }

        // --------------------------------------------------------
        // ACTIVE → INACTIVE
        // --------------------------------------------------------

        customer.setStatus("INACTIVE");

        customerRepository.save(customer);
    }
}
