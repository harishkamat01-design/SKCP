package com.skcp.controller;

import com.skcp.common.ApiResponse;
import com.skcp.dto.request.rawmaterial.RawMaterialCreateRequest;
import com.skcp.dto.request.rawmaterial.RawMaterialUpdateRequest;
import com.skcp.dto.response.rawmaterial.RawMaterialResponse;
import com.skcp.dto.response.rawmaterial.RawMaterialSummaryResponse;
import com.skcp.service.RawMaterialService;

import jakarta.validation.Valid;

import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/raw-materials")
public class RawMaterialController {

    private final RawMaterialService rawMaterialService;


    // ============================================================
    // CONSTRUCTOR INJECTION
    // ============================================================

    public RawMaterialController(
            RawMaterialService rawMaterialService) {

        this.rawMaterialService = rawMaterialService;
    }


    // ============================================================
    // GET ALL RAW MATERIALS
    // ============================================================

    @GetMapping
    public ResponseEntity<
            ApiResponse<List<RawMaterialSummaryResponse>>
            > getAllRawMaterials() {

        List<RawMaterialSummaryResponse> rawMaterials =
                rawMaterialService.getAllRawMaterials();

        return ResponseEntity.ok(
                ApiResponse.success(
                        "Raw materials retrieved successfully",
                        rawMaterials
                )
        );
    }


    // ============================================================
    // GET RAW MATERIAL BY ID
    // ============================================================

    @GetMapping("/{id}")
    public ResponseEntity<
            ApiResponse<RawMaterialResponse>
            > getRawMaterialById(
                    @PathVariable Integer id) {

        RawMaterialResponse rawMaterial =
                rawMaterialService.getRawMaterialById(id);

        return ResponseEntity.ok(
                ApiResponse.success(
                        "Raw material retrieved successfully",
                        rawMaterial
                )
        );
    }


    // ============================================================
    // CREATE RAW MATERIAL
    // ============================================================

    @PostMapping
    public ResponseEntity<
            ApiResponse<RawMaterialResponse>
            > createRawMaterial(
                    @Valid
                    @RequestBody RawMaterialCreateRequest request) {

        RawMaterialResponse savedRawMaterial =
                rawMaterialService.createRawMaterial(request);

        return ResponseEntity.status(HttpStatus.CREATED).body(
                ApiResponse.success(
                        "Raw material created successfully",
                        savedRawMaterial
                )
        );
    }


    // ============================================================
    // UPDATE RAW MATERIAL
    // ============================================================

    @PutMapping("/{id}")
    public ResponseEntity<
            ApiResponse<RawMaterialResponse>
            > updateRawMaterial(
                    @PathVariable Integer id,
                    @Valid
                    @RequestBody RawMaterialUpdateRequest request) {

        RawMaterialResponse updatedRawMaterial =
                rawMaterialService.updateRawMaterial(
                        id,
                        request);

        return ResponseEntity.ok(
                ApiResponse.success(
                        "Raw material updated successfully",
                        updatedRawMaterial
                )
        );
    }


    // ============================================================
    // DELETE RAW MATERIAL
    // ============================================================

    @DeleteMapping("/{id}")
    public ResponseEntity<
            ApiResponse<Void>
            > deleteRawMaterial(
                    @PathVariable Integer id) {

        rawMaterialService.deleteRawMaterial(id);

        return ResponseEntity.ok(
                ApiResponse.<Void>success(
                        "Raw material deleted successfully",
                        null
                )
        );
    }
}
