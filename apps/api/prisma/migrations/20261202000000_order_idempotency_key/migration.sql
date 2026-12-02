-- Idempotency-Key cho POST /orders: cùng user + cùng key chỉ tạo một đơn.
-- Đơn cũ có idempotencyKey = NULL; PostgreSQL cho phép nhiều NULL trong unique index.

-- AlterTable
ALTER TABLE "Order" ADD COLUMN "idempotencyKey" TEXT;

-- CreateIndex
CREATE UNIQUE INDEX "Order_userId_idempotencyKey_key" ON "Order"("userId", "idempotencyKey");
