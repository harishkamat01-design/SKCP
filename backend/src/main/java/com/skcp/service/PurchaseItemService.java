package com.skcp.service;

import com.skcp.dto.request.purchaseitem.PurchaseItemCreateRequest;
import com.skcp.dto.request.purchaseitem.PurchaseItemUpdateRequest;
import com.skcp.dto.response.purchaseitem.PurchaseItemResponse;
import com.skcp.entity.Purchase;
import com.skcp.entity.PurchaseItem;
import com.skcp.entity.RawMaterial;
import com.skcp.enums.RecordStatus;
import com.skcp.exception.ResourceNotFoundException;
import com.skcp.mapper.PurchaseItemMapper;
import com.skcp.repository.PurchaseItemRepository;
import com.skcp.repository.PurchaseRepository;
import com.skcp.repository.RawMaterialRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.util.List;

@Service
public class PurchaseItemService
{

    private final PurchaseItemRepository purchaseItemRepository;
    private final PurchaseRepository purchaseRepository;
    private final RawMaterialRepository rawMaterialRepository;


    // ============================================================
    // CONSTRUCTOR
    // ============================================================

    public PurchaseItemService(
            PurchaseItemRepository purchaseItemRepository,
            PurchaseRepository purchaseRepository,
            RawMaterialRepository rawMaterialRepository
    )
    {
        this.purchaseItemRepository = purchaseItemRepository;
        this.purchaseRepository = purchaseRepository;
        this.rawMaterialRepository = rawMaterialRepository;
    }


    // ============================================================
    // CREATE PURCHASE ITEM
    // ============================================================

    @Transactional
    public PurchaseItemResponse createPurchaseItem(
            Integer purchaseId,
            PurchaseItemCreateRequest request
    )
    {
        Purchase purchase =
                purchaseRepository.findById(purchaseId)
                        .orElseThrow(() ->
                                new ResourceNotFoundException(
                                        "Purchase not found with id: "
                                                + purchaseId
                                )
                        );


        RawMaterial rawMaterial =
                rawMaterialRepository.findById(
                        request.getRawMaterialId()
                )
                .orElseThrow(() ->
                        new ResourceNotFoundException(
                                "Raw material not found with id: "
                                        + request.getRawMaterialId()
                        )
                );


        PurchaseItem purchaseItem =
                PurchaseItemMapper.toEntity(request);


        purchaseItem.setPurchase(purchase);
        purchaseItem.setRawMaterial(rawMaterial);
        purchaseItem.setStatus(RecordStatus.ACTIVE);


        // ========================================================
        // BACKEND CALCULATION
        // ========================================================

        BigDecimal lineAmount =
                request.getQuantity()
                        .multiply(request.getUnitPrice());

        purchaseItem.setLineAmount(lineAmount);


        PurchaseItem savedPurchaseItem =
                purchaseItemRepository.save(purchaseItem);


        // Recalculate parent Purchase total
        recalculatePurchaseTotal(purchase);


        return PurchaseItemMapper.toResponse(
                savedPurchaseItem
        );
    }


    // ============================================================
    // RECALCULATE PURCHASE TOTAL
    // ============================================================

    /*
     * Only ACTIVE PurchaseItems contribute to Purchase.totalAmount.
     *
     * INACTIVE items are logically deleted and therefore excluded.
     */

    private void recalculatePurchaseTotal(
            Purchase purchase
    )
    {
        BigDecimal totalAmount =
                purchaseItemRepository
                        .findByPurchaseAndStatus(
                                purchase,
                                RecordStatus.ACTIVE
                        )
                        .stream()
                        .map(PurchaseItem::getLineAmount)
                        .filter(lineAmount -> lineAmount != null)
                        .reduce(
                                BigDecimal.ZERO,
                                BigDecimal::add
                        );


        purchase.setTotalAmount(totalAmount);

        purchaseRepository.save(purchase);
    }


    // ============================================================
    // GET ALL ACTIVE PURCHASE ITEMS
    // ============================================================

    public List<PurchaseItemResponse> getAllPurchaseItems()
    {
        return purchaseItemRepository
                .findByStatus(RecordStatus.ACTIVE)
                .stream()
                .map(PurchaseItemMapper::toResponse)
                .toList();
    }


    // ============================================================
    // GET ACTIVE PURCHASE ITEM BY ID
    // ============================================================

    public PurchaseItemResponse getPurchaseItemById(
            Integer id
    )
    {
        PurchaseItem purchaseItem =
                purchaseItemRepository
                        .findByPurchaseItemIdAndStatus(
                                id,
                                RecordStatus.ACTIVE
                        )
                        .orElseThrow(() ->
                                new ResourceNotFoundException(
                                        "Purchase item not found with id: "
                                                + id
                                )
                        );


        return PurchaseItemMapper.toResponse(
                purchaseItem
        );
    }


    // ============================================================
    // UPDATE PURCHASE ITEM
    // ============================================================

    @Transactional
    public PurchaseItemResponse updatePurchaseItem(
            Integer id,
            PurchaseItemUpdateRequest request
    )
    {
        PurchaseItem purchaseItem =
                purchaseItemRepository
                        .findByPurchaseItemIdAndStatus(
                                id,
                                RecordStatus.ACTIVE
                        )
                        .orElseThrow(() ->
                                new ResourceNotFoundException(
                                        "Purchase item not found with id: "
                                                + id
                                )
                        );


        RawMaterial rawMaterial =
                rawMaterialRepository.findById(
                        request.getRawMaterialId()
                )
                .orElseThrow(() ->
                        new ResourceNotFoundException(
                                "Raw material not found with id: "
                                        + request.getRawMaterialId()
                        )
                );


        Purchase purchase =
                purchaseItem.getPurchase();


        // Update editable fields
        PurchaseItemMapper.updateEntity(
                purchaseItem,
                request
        );


        purchaseItem.setRawMaterial(rawMaterial);


        // ========================================================
        // BACKEND CALCULATION
        // ========================================================

        BigDecimal lineAmount =
                request.getQuantity()
                        .multiply(request.getUnitPrice());

        purchaseItem.setLineAmount(lineAmount);


        PurchaseItem updatedPurchaseItem =
                purchaseItemRepository.save(purchaseItem);


        // Recalculate parent Purchase total
        recalculatePurchaseTotal(purchase);


        return PurchaseItemMapper.toResponse(
                updatedPurchaseItem
        );
    }


    // ============================================================
    // SOFT DELETE PURCHASE ITEM
    // ============================================================

    @Transactional
    public void deletePurchaseItem(
            Integer id
    )
    {
        PurchaseItem purchaseItem =
                purchaseItemRepository
                        .findByPurchaseItemIdAndStatus(
                                id,
                                RecordStatus.ACTIVE
                        )
                        .orElseThrow(() ->
                                new ResourceNotFoundException(
                                        "Purchase item not found with id: "
                                                + id
                                )
                        );


        Purchase purchase =
                purchaseItem.getPurchase();


        // ========================================================
        // SOFT DELETE
        // ========================================================

        purchaseItem.setStatus(
                RecordStatus.INACTIVE
        );


        purchaseItemRepository.save(purchaseItem);


        // ========================================================
        // RECALCULATE PARENT TOTAL
        // ========================================================

        recalculatePurchaseTotal(purchase);
    }

}
