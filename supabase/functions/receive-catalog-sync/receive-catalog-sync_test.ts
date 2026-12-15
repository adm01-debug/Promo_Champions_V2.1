import { assertEquals } from "https://deno.land/std@0.224.0/assert/mod.ts";
import { toRow } from "./index.ts";
import { validateNumber } from "../_shared/validation.ts";


Deno.test("toRow converte produto do V4 para a linha do espelho", () => {
  const row = toRow({
    sku: "  CAM-001 ",
    name: "Camiseta Personalizada",
    description: "Algodão",
    category_name: "Vestuário",
    sale_price: "39.90",
    stock_quantity: 12.7,
    order_count: 5,
  });
  assertEquals(row, {
    sku: "CAM-001",
    name: "Camiseta Personalizada",
    category: "Vestuário",
    price: 39.9,
    stock_quantity: 12,
    description: "Algodão",
    sales_count: 5,
    deleted_at: null,
  });
});

Deno.test("toRow descarta produto sem sku (chave natural do upsert)", () => {
  assertEquals(toRow({ name: "Sem SKU" }), null);
  assertEquals(toRow({ sku: "   " }), null);
  assertEquals(toRow(null), null);
  assertEquals(toRow("sku"), null);
});

Deno.test("toRow aplica padrões seguros para campos ausentes", () => {
  const row = toRow({ sku: "X1" });
  assertEquals(row?.name, "X1");
  assertEquals(row?.category, "Sem categoria");
  assertEquals(row?.price, 0);
  assertEquals(row?.stock_quantity, 0);
  assertEquals(row?.description, null);
});

Deno.test("toRow marca soft-delete quando o V4 sinaliza is_deleted", () => {
  const row = toRow({ sku: "X2", is_deleted: true });
  assertEquals(typeof row?.deleted_at, "string");
  assertEquals(row?.deleted_at !== null, true);
  assertEquals(toRow({ sku: "X3", is_deleted: false })?.deleted_at, null);
});

Deno.test("toRow sobrevive a valores não numéricos sem gravar NaN", () => {
  const row = toRow({ sku: "X4", sale_price: "abc", stock_quantity: null, order_count: "?" });
  assertEquals(row?.price, 0);
  assertEquals(row?.stock_quantity, 0);
  assertEquals(row?.sales_count, 0);
});
Deno.test("toRow nunca grava estoque negativo (CHECK products_stock_positive)", () => {
  const row = toRow({ sku: "X5", stock_quantity: -3 });
  assertEquals(row?.stock_quantity, 0);
});

Deno.test("validateNumber recusa estoque negativo com min 0 (D063)", () => {
  assertEquals(
    validateNumber(-1, "payload.products[0].stock_quantity", { integer: true, min: 0 }),
    {
      field: "payload.products[0].stock_quantity",
      message: "payload.products[0].stock_quantity deve ser no mínimo 0",
    },
  );
  assertEquals(
    validateNumber(0, "payload.products[0].stock_quantity", { integer: true, min: 0 }),
    null,
  );
});
