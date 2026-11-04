package com.skcp.controller;

import com.skcp.common.ApiResponse;
import com.skcp.dto.request.customer.CustomerCreateRequest;
import com.skcp.dto.request.customer.CustomerUpdateRequest;
import com.skcp.dto.response.customer.CustomerResponse;
import com.skcp.dto.response.customer.CustomerSummaryResponse;
import com.skcp.service.CustomerService;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/customers")
public class CustomerController
{
    private final CustomerService customerService;

    public CustomerController(CustomerService customerService)
    {
        this.customerService = customerService;
    }

    // ============================================================
    // GET ALL ACTIVE CUSTOMERS
    // ============================================================

    @GetMapping
    public ResponseEntity<
            ApiResponse<List<CustomerSummaryResponse>>
            > getAllCustomers()
    {
        List<CustomerSummaryResponse> customers =
                customerService.getAllCustomers();

        return ResponseEntity.ok(
                ApiResponse.success(
                        "Customers retrieved successfully",
                        customers
                )
        );
    }

    // ============================================================
    // GET CUSTOMER BY ID
    // ============================================================

    @GetMapping("/{id}")
    public ResponseEntity<
            ApiResponse<CustomerResponse>
            > getCustomerById(
            @PathVariable Integer id
    )
    {
        CustomerResponse customer =
                customerService.getCustomerById(id);

        return ResponseEntity.ok(
                ApiResponse.success(
                        "Customer retrieved successfully",
                        customer
                )
        );
    }

    // ============================================================
    // CREATE CUSTOMER
    // ============================================================

    @PostMapping
    public ResponseEntity<
            ApiResponse<CustomerResponse>
            > createCustomer(
            @Valid
            @RequestBody CustomerCreateRequest request
    )
    {
        CustomerResponse savedCustomer =
                customerService.createCustomer(request);

        return ResponseEntity
                .status(HttpStatus.CREATED)
                .body(
                        ApiResponse.success(
                                "Customer created successfully",
                                savedCustomer
                        )
                );
    }

    // ============================================================
    // UPDATE CUSTOMER
    // ============================================================

    @PutMapping("/{id}")
    public ResponseEntity<
            ApiResponse<CustomerResponse>
            > updateCustomer(
            @PathVariable Integer id,
            @Valid
            @RequestBody CustomerUpdateRequest request
    )
    {
        CustomerResponse updatedCustomer =
                customerService.updateCustomer(
                        id,
                        request
                );

        return ResponseEntity.ok(
                ApiResponse.success(
                        "Customer updated successfully",
                        updatedCustomer
                )
        );
    }

    // ============================================================
    // DELETE / SOFT DELETE CUSTOMER
    // ============================================================
    //
    // ACTIVE → INACTIVE
    //
    // Database row is preserved.
    //
    // API returns:
    //
    // 200 OK
    // {
    //     "data": null,
    //     "message": "Customer deleted successfully",
    //     "status": "SUCCESS",
    //     "timestamp": "..."
    // }
    //
    // Already INACTIVE:
    //     409 CONFLICT
    //
    // Non-existent ID:
    //     404 NOT FOUND
    //
    // ============================================================

    @DeleteMapping("/{id}")
    public ResponseEntity<
            ApiResponse<Void>
            > deleteCustomer(
            @PathVariable Integer id
    )
    {
        customerService.deleteCustomer(id);

        return ResponseEntity.ok(
                ApiResponse.<Void>success(
                        "Customer deleted successfully",
                        null
                )
        );
    }
}
