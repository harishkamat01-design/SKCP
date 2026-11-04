package com.skcp.mapper;

import com.skcp.dto.request.customer.CustomerCreateRequest;
import com.skcp.dto.request.customer.CustomerUpdateRequest;
import com.skcp.dto.response.customer.CustomerResponse;
import com.skcp.dto.response.customer.CustomerSummaryResponse;
import com.skcp.entity.Customer;
import org.modelmapper.ModelMapper;
import org.springframework.stereotype.Component;

@Component
public class CustomerMapper
{
    private final ModelMapper modelMapper;

    public CustomerMapper(ModelMapper modelMapper)
    {
        this.modelMapper = modelMapper;
    }

    public Customer toEntity(CustomerCreateRequest request)
    {
        return modelMapper.map(
                request,
                Customer.class
        );
    }

    public void updateEntity(
            CustomerUpdateRequest request,
            Customer customer
    )
    {
        modelMapper.map(
                request,
                customer
        );
    }

    public CustomerResponse toResponse(Customer customer)
    {
        return modelMapper.map(
                customer,
                CustomerResponse.class
        );
    }

    public CustomerSummaryResponse toSummaryResponse(
            Customer customer
    )
    {
        return modelMapper.map(
                customer,
                CustomerSummaryResponse.class
        );
    }
}
