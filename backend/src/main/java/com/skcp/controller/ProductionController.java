package com.skcp.controller;

import com.skcp.common.ApiResponse;
import com.skcp.dto.request.production.ProductionCreateRequest;
import com.skcp.dto.request.production.ProductionUpdateRequest;
import com.skcp.dto.response.production.ProductionResponse;
import com.skcp.dto.response.production.ProductionSummaryResponse;
import com.skcp.service.ProductionService;

import jakarta.validation.Valid;

import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/productions")
public class ProductionController {

    private final ProductionService productionService;


    // ============================================================
    // CONSTRUCTOR INJECTION
    // ============================================================

    public ProductionController(ProductionService productionService) {
        this.productionService = productionService;
    }


    // ============================================================
    // GET ALL PRODUCTIONS
    // ============================================================

    @GetMapping
    public ResponseEntity<
            ApiResponse<List<ProductionSummaryResponse>>
            > getAllProductions() {

        List<ProductionSummaryResponse> productions =
                productionService.getAllProductions();

        return ResponseEntity.ok(
                ApiResponse.success(
                        "Production records retrieved successfully",
                        productions
                )
        );
    }


    // ============================================================
    // GET PRODUCTION BY ID
    // ============================================================

    @GetMapping("/{id}")
    public ResponseEntity<
            ApiResponse<ProductionResponse>
            > getProductionById(
                    @PathVariable Integer id) {

        ProductionResponse production =
                productionService.getProductionById(id);

        return ResponseEntity.ok(
                ApiResponse.success(
                        "Production record retrieved successfully",
                        production
                )
        );
    }


    // ============================================================
    // CREATE PRODUCTION
    // ============================================================

    @PostMapping
    public ResponseEntity<
            ApiResponse<ProductionResponse>
            > createProduction(
                    @Valid
                    @RequestBody ProductionCreateRequest request) {

        ProductionResponse savedProduction =
                productionService.createProduction(request);

        return ResponseEntity
                .status(HttpStatus.CREATED)
                .body(
                        ApiResponse.success(
                                "Production record created successfully",
                                savedProduction
                        )
                );
    }


    // ============================================================
    // UPDATE PRODUCTION
    // ============================================================

    @PutMapping("/{id}")
    public ResponseEntity<
            ApiResponse<ProductionResponse>
            > updateProduction(
                    @PathVariable Integer id,
                    @Valid
                    @RequestBody ProductionUpdateRequest request) {

        ProductionResponse updatedProduction =
                productionService.updateProduction(
                        id,
                        request
                );

        return ResponseEntity.ok(
                ApiResponse.success(
                        "Production record updated successfully",
                        updatedProduction
                )
        );
    }


    // ============================================================
    // DELETE PRODUCTION
    // ============================================================

    @DeleteMapping("/{id}")
    public ResponseEntity<
            ApiResponse<Void>
            > deleteProduction(
                    @PathVariable Integer id) {

        productionService.deleteProduction(id);

        return ResponseEntity.ok(
                ApiResponse.<Void>success(
                        "Production record deleted successfully",
                        null
                )
        );
    }
}
