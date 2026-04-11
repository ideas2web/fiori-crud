sap.ui.define([
    "sap/ui/core/mvc/Controller",
    "sap/ui/model/json/JSONModel",
    "sap/ui/model/Filter",
    "sap/ui/model/FilterOperator",
    "sap/ui/model/Sorter",
    "sap/m/MessageToast",
    "sap/m/MessageBox",
    "sap/m/Dialog",
    "sap/m/Button",
    "sap/m/Input",
    "sap/m/Label",
    "sap/m/VBox",
    "sap/m/Select",
    "sap/m/StepInput",
    "sap/ui/core/Item"
], function (
    Controller,
    JSONModel,
    Filter,
    FilterOperator,
    Sorter,
    MessageToast,
    MessageBox,
    Dialog,
    Button,
    Input,
    Label,
    VBox,
    Select,
    StepInput,
    CoreItem
) {
    "use strict";

    return Controller.extend("com.myapp.mycrudapp.controller.List", {

        // ─────────────────────────────────────────────────────────────
        // LIFECYCLE
        // ─────────────────────────────────────────────────────────────

        onInit: function () {
            var oModel = new JSONModel({
                Products: [
                    {
                        ProductID:   1,
                        ProductName: "ThinkPad X1 Carbon",
                        Category:    "Electronics",
                        Price:       1499.99,
                        Stock:       25
                    },
                    {
                        ProductID:   2,
                        ProductName: "Ergonomic Desk Chair",
                        Category:    "Furniture",
                        Price:       389.00,
                        Stock:       12
                    },
                    {
                        ProductID:   3,
                        ProductName: "27-inch 4K Monitor",
                        Category:    "Electronics",
                        Price:       649.50,
                        Stock:       8
                    }
                ]
            });

            this.getView().setModel(oModel);

            // Internal state trackers
            this._nextID    = 4;
            this._bEdit     = false;
            this._editIndex = -1;
            this._oDialog   = null;
        },

        // ─────────────────────────────────────────────────────────────
        // READ — SEARCH
        // ─────────────────────────────────────────────────────────────

        onSearch: function (oEvent) {
            var sQuery   = oEvent.getParameter("newValue") ||
                           oEvent.getParameter("query") || "";
            var oTable   = this.byId("productTable");
            var oBinding = oTable.getBinding("items");

            if (sQuery.trim()) {
                var oFilter = new Filter({
                    filters: [
                        new Filter("ProductName", FilterOperator.Contains, sQuery),
                        new Filter("Category",    FilterOperator.Contains, sQuery)
                    ],
                    and: false  // OR — match either field
                });
                oBinding.filter([oFilter]);
            } else {
                oBinding.filter([]); // Clear — show all records
            }
        },

        // ─────────────────────────────────────────────────────────────
        // READ — SORT
        // ─────────────────────────────────────────────────────────────

        onSort: function (oEvent) {
            var sKey     = oEvent.getParameter("selectedItem").getKey();
            var oTable   = this.byId("productTable");
            var oBinding = oTable.getBinding("items");
            oBinding.sort(new Sorter(sKey, false)); // false = ascending
        },

        // ─────────────────────────────────────────────────────────────
        // CREATE — Open dialog in Add mode
        // ─────────────────────────────────────────────────────────────

        onAdd: function () {
            this._bEdit     = false;
            this._editIndex = -1;
            this._openDialog(
                {
                    ProductName: "",
                    Category:    "Electronics",
                    Price:       0,
                    Stock:       0
                },
                "Add Product"
            );
        },

        // ─────────────────────────────────────────────────────────────
        // UPDATE — Open dialog in Edit mode
        // ─────────────────────────────────────────────────────────────

        onEdit: function (oEvent) {
            // Button → HBox → ColumnListItem (cells aggregation is transparent)
            var oListItem = oEvent.getSource().getParent().getParent();
            var oCtx      = oListItem.getBindingContext();
            var oData     = oCtx.getObject();

            // Extract array index from path e.g. "/Products/2" → 2
            this._editIndex = parseInt(oCtx.getPath().split("/").pop(), 10);
            this._bEdit     = true;

            this._openDialog(
                {
                    ProductName: oData.ProductName,
                    Category:    oData.Category,
                    Price:       oData.Price,
                    Stock:       oData.Stock
                },
                "Edit Product"
            );
        },

        // ─────────────────────────────────────────────────────────────
        // DELETE — Confirm then remove
        // ─────────────────────────────────────────────────────────────

        onDelete: function (oEvent) {
            var oListItem = oEvent.getSource().getParent().getParent();
            var oCtx      = oListItem.getBindingContext();
            var oProduct  = oCtx.getObject();
            var iIndex    = parseInt(oCtx.getPath().split("/").pop(), 10);

            MessageBox.confirm(
                "Are you sure you want to delete \"" + oProduct.ProductName + "\"?\nThis action cannot be undone.",
                {
                    title:            "Confirm Delete",
                    icon:             MessageBox.Icon.WARNING,
                    actions:          [MessageBox.Action.DELETE, MessageBox.Action.CANCEL],
                    emphasizedAction: MessageBox.Action.CANCEL,
                    onClose: function (sAction) {
                        if (sAction === MessageBox.Action.DELETE) {
                            this._doDelete(iIndex);
                        }
                    }.bind(this)
                }
            );
        },

        _doDelete: function (iIndex) {
            var oModel    = this.getView().getModel();
            var aProducts = oModel.getProperty("/Products");

            aProducts.splice(iIndex, 1);
            oModel.setProperty("/Products", aProducts.slice());

            MessageToast.show("Product deleted successfully.");
        },

        // ─────────────────────────────────────────────────────────────
        // DIALOG — Shared helper for Add and Edit
        // ─────────────────────────────────────────────────────────────

        _openDialog: function (oDefaults, sTitle) {

            // ── Build input controls ──────────────────────────────────
            this._oNameInput = new Input({
                value:       oDefaults.ProductName,
                placeholder: "Enter product name",
                width:       "100%"
            });

            this._oCategorySelect = new Select({
                width: "100%",
                items: [
                    new CoreItem({ key: "Electronics", text: "Electronics" }),
                    new CoreItem({ key: "Furniture",   text: "Furniture"   }),
                    new CoreItem({ key: "Software",    text: "Software"    }),
                    new CoreItem({ key: "Other",       text: "Other"       })
                ]
            });
            this._oCategorySelect.setSelectedKey(oDefaults.Category);

            this._oPriceInput = new Input({
                value:       String(oDefaults.Price),
                type:        "Number",
                placeholder: "0.00",
                width:       "100%"
            });

            this._oStockInput = new StepInput({
                value: oDefaults.Stock,
                min:   0,
                max:   9999,
                step:  1,
                width: "100%"
            });

            // ── Build dialog ──────────────────────────────────────────
            this._oDialog = new Dialog({
                title:        sTitle,
                contentWidth: "400px",
                draggable:    true,
                resizable:    true,

                content: [
                    new VBox({
                        items: [
                            new Label({ text: "Product Name", required: true }),
                            this._oNameInput,

                            new Label({ text: "Category",    required: false }),
                            this._oCategorySelect,

                            new Label({ text: "Price (USD)", required: true }),
                            this._oPriceInput,

                            new Label({ text: "Stock" }),
                            this._oStockInput
                        ]
                    }).addStyleClass("sapUiSmallMargin")
                ],

                beginButton: new Button({
                    text:  "Save",
                    type:  "Emphasized",
                    press: this._onSave.bind(this)
                }),

                endButton: new Button({
                    text:  "Cancel",
                    press: this._closeDialog.bind(this)
                }),

                afterClose: function () {
                    if (this._oDialog) {
                        this._oDialog.destroy();
                        this._oDialog = null;
                    }
                }.bind(this)
            });

            this.getView().addDependent(this._oDialog);
            this._oDialog.open();
        },

        // ─────────────────────────────────────────────────────────────
        // SAVE — Handles both Create and Update
        // ─────────────────────────────────────────────────────────────

        _onSave: function () {

            // ── Collect values ────────────────────────────────────────
            var sName     = this._oNameInput.getValue().trim();
            var sCategory = this._oCategorySelect.getSelectedKey();
            var fPrice    = parseFloat(this._oPriceInput.getValue());
            var iStock    = parseInt(this._oStockInput.getValue(), 10);

            // ── Validation ────────────────────────────────────────────
            if (!sName) {
                MessageBox.error("Product Name is required.");
                return;
            }
            if (isNaN(fPrice) || fPrice <= 0) {
                MessageBox.error("Price must be a number greater than 0.");
                return;
            }
            if (isNaN(iStock) || iStock < 0) {
                MessageBox.error("Stock must be 0 or more.");
                return;
            }

            // ── Persist ───────────────────────────────────────────────
            var oModel    = this.getView().getModel();
            var aProducts = oModel.getProperty("/Products");

            var oProduct = {
                ProductName: sName,
                Category:    sCategory,
                Price:       fPrice,
                Stock:       iStock
            };

            if (this._bEdit) {
                // UPDATE — preserve original ProductID
                oProduct.ProductID = aProducts[this._editIndex].ProductID;
                aProducts[this._editIndex] = oProduct;
                MessageToast.show("\"" + sName + "\" updated successfully.");
            } else {
                // CREATE — assign a new ProductID
                oProduct.ProductID = this._nextID++;
                aProducts.push(oProduct);
                MessageToast.show("\"" + sName + "\" added successfully.");
            }

            // Trigger UI refresh
            oModel.setProperty("/Products", aProducts.slice());
            this._closeDialog();
        },

        // ─────────────────────────────────────────────────────────────
        // CLOSE DIALOG
        // ─────────────────────────────────────────────────────────────

        _closeDialog: function () {
            if (this._oDialog) {
                this._oDialog.close();
            }
        }

    });
});