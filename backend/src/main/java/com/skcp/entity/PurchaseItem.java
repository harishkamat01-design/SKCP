package com.skcp.entity;

import com.skcp.enums.RecordStatus;
import jakarta.persistence.*;

import java.math.BigDecimal;
import java.time.LocalDateTime;

@Entity
@Table(name = "purchase_item")
public class PurchaseItem
{

    // ============================================================
    // PRIMARY KEY
    // ============================================================

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(name = "purchase_item_id")
    private Integer purchaseItemId;


    // ============================================================
    // PARENT : PURCHASE
    // ============================================================

    @ManyToOne
    @JoinColumn(name = "purchase_id", nullable = false)
    private Purchase purchase;


    // ============================================================
    // PARENT : RAW MATERIAL
    // ============================================================

    @ManyToOne
    @JoinColumn(name = "raw_material_id", nullable = false)
    private RawMaterial rawMaterial;


    // ============================================================
    // PURCHASE ITEM DETAILS
    // ============================================================

    @Column(
            name = "quantity",
            nullable = false,
            precision = 10,
            scale = 2
    )
    private BigDecimal quantity;


    @Column(
            name = "unit",
            nullable = false,
            length = 30
    )
    private String unit;


    @Column(
            name = "unit_price",
            nullable = false,
            precision = 12,
            scale = 2
    )
    private BigDecimal unitPrice;


    @Column(
            name = "line_amount",
            nullable = false,
            precision = 12,
            scale = 2
    )
    private BigDecimal lineAmount;


    @Column(name = "remarks")
    private String remarks;


    // ============================================================
    // RECORD STATUS
    // ============================================================

    /*
     * SKCP SOFT DELETE STANDARD
     *
     * ACTIVE   = normal business record
     * INACTIVE = logically deleted record
     *
     * Records are NEVER physically deleted from the database.
     */

    @Enumerated(EnumType.STRING)
    @Column(
            name = "status",
            nullable = false,
            length = 20
    )
    private RecordStatus status;


    // ============================================================
    // AUDIT
    // ============================================================

    @Column(
            name = "created_at",
            updatable = false
    )
    private LocalDateTime createdAt;


    // ============================================================
    // PRE-PERSIST
    // ============================================================

    @PrePersist
    public void prePersist()
    {
        this.createdAt = LocalDateTime.now();

        /*
         * Every newly created PurchaseItem is ACTIVE
         * unless explicitly assigned otherwise by the
         * backend business logic.
         */
        if (this.status == null)
        {
            this.status = RecordStatus.ACTIVE;
        }
    }


    // ============================================================
    // DEFAULT CONSTRUCTOR
    // ============================================================

    public PurchaseItem()
    {

    }


    // ============================================================
    // GETTERS AND SETTERS
    // ============================================================

    public Integer getPurchaseItemId()
    {
        return purchaseItemId;
    }

    public void setPurchaseItemId(Integer purchaseItemId)
    {
        this.purchaseItemId = purchaseItemId;
    }


    public Purchase getPurchase()
    {
        return purchase;
    }

    public void setPurchase(Purchase purchase)
    {
        this.purchase = purchase;
    }


    public RawMaterial getRawMaterial()
    {
        return rawMaterial;
    }

    public void setRawMaterial(RawMaterial rawMaterial)
    {
        this.rawMaterial = rawMaterial;
    }


    public BigDecimal getQuantity()
    {
        return quantity;
    }

    public void setQuantity(BigDecimal quantity)
    {
        this.quantity = quantity;
    }


    public String getUnit()
    {
        return unit;
    }

    public void setUnit(String unit)
    {
        this.unit = unit;
    }


    public BigDecimal getUnitPrice()
    {
        return unitPrice;
    }

    public void setUnitPrice(BigDecimal unitPrice)
    {
        this.unitPrice = unitPrice;
    }


    public BigDecimal getLineAmount()
    {
        return lineAmount;
    }

    public void setLineAmount(BigDecimal lineAmount)
    {
        this.lineAmount = lineAmount;
    }


    public String getRemarks()
    {
        return remarks;
    }

    public void setRemarks(String remarks)
    {
        this.remarks = remarks;
    }


    public RecordStatus getStatus()
    {
        return status;
    }

    public void setStatus(RecordStatus status)
    {
        this.status = status;
    }


    public LocalDateTime getCreatedAt()
    {
        return createdAt;
    }

    public void setCreatedAt(LocalDateTime createdAt)
    {
        this.createdAt = createdAt;
    }
}