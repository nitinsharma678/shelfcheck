package com.shelfcheck.dto;

import java.util.List;

public class OrderRequestDTO {
    private String shopId;
    private String customerName;
    private String customerPhone;
    private String deliveryAddress;
    private Double totalAmount;
    private String itemsJson;
    private List<OrderItemDetail> items;

    public static class OrderItemDetail {
        private String id;
        private String name;
        private Double price;
        private Integer quantity;
        private String unit;

        public OrderItemDetail() {}

        public OrderItemDetail(String id, String name, Double price, Integer quantity, String unit) {
            this.id = id;
            this.name = name;
            this.price = price;
            this.quantity = quantity;
            this.unit = unit;
        }

        public String getId() { return id; }
        public void setId(String id) { this.id = id; }
        public String getName() { return name; }
        public void setName(String name) { this.name = name; }
        public Double getPrice() { return price; }
        public void setPrice(Double price) { this.price = price; }
        public Integer getQuantity() { return quantity; }
        public void setQuantity(Integer quantity) { this.quantity = quantity; }
        public String getUnit() { return unit; }
        public void setUnit(String unit) { this.unit = unit; }
    }

    public OrderRequestDTO() {}

    public String getShopId() { return shopId; }
    public void setShopId(String shopId) { this.shopId = shopId; }
    public String getCustomerName() { return customerName; }
    public void setCustomerName(String customerName) { this.customerName = customerName; }
    public String getCustomerPhone() { return customerPhone; }
    public void setCustomerPhone(String customerPhone) { this.customerPhone = customerPhone; }
    public String getDeliveryAddress() { return deliveryAddress; }
    public void setDeliveryAddress(String deliveryAddress) { this.deliveryAddress = deliveryAddress; }
    public Double getTotalAmount() { return totalAmount; }
    public void setTotalAmount(Double totalAmount) { this.totalAmount = totalAmount; }
    public String getItemsJson() { return itemsJson; }
    public void setItemsJson(String itemsJson) { this.itemsJson = itemsJson; }
    public List<OrderItemDetail> getItems() { return items; }
    public void setItems(List<OrderItemDetail> items) { this.items = items; }
}
